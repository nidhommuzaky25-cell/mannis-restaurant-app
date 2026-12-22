using be.Repositories;
using Microsoft.IdentityModel.Tokens;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using Microsoft.Extensions.Configuration;

namespace be.Services
{
    public class AuthService : IAuthService
    {
        private readonly IAdminRepository _adminRepository;
        private readonly IConfiguration _configuration;
        private static readonly Dictionary<string, (string Username, DateTime ExpiresAt)> _refreshTokenStore = new();

        public AuthService(IAdminRepository adminRepository, IConfiguration configuration)
        {
            _adminRepository = adminRepository;
            _configuration = configuration;
        }

        public async Task<(bool IsSuccess, string? Token, string? Username, string? RefreshToken, string? ErrorMessage)> LoginAsync(string username, string password)
        {
            if (string.IsNullOrEmpty(username) || string.IsNullOrEmpty(password))
            {
                return (false, null, null, null, "Username dan password wajib diisi.");
            }

            var admin = await _adminRepository.GetAdminByUsernameAsync(username);

            if (admin == null || admin.PasswordHash != password)
            {
                return (false, null, null, null, "Username atau password salah!");
            }

            // Generate JWT Token and Refresh Token
            var token = GenerateJwtToken(admin.Username);
            var refreshToken = GenerateRefreshToken();
            
            // Store refresh token with 7 days expiry
            _refreshTokenStore[refreshToken] = (admin.Username, DateTime.UtcNow.AddDays(7));

            return (true, token, admin.Username, refreshToken, null);
        }

        public async Task<(bool IsSuccess, string? NewToken, string? NewRefreshToken, string? ErrorMessage)> RefreshTokenAsync(string refreshToken)
        {
            if (string.IsNullOrEmpty(refreshToken))
            {
                return (false, null, null, "Refresh token is required.");
            }

            // Check if refresh token exists and not expired
            if (!_refreshTokenStore.TryGetValue(refreshToken, out var tokenData))
            {
                return (false, null, null, "Invalid refresh token.");
            }

            if (tokenData.ExpiresAt < DateTime.UtcNow)
            {
                _refreshTokenStore.Remove(refreshToken);
                return (false, null, null, "Refresh token expired.");
            }

            // Verify user still exists
            var admin = await _adminRepository.GetAdminByUsernameAsync(tokenData.Username);
            if (admin == null)
            {
                _refreshTokenStore.Remove(refreshToken);
                return (false, null, null, "User no longer exists.");
            }

            // Generate new tokens
            var newToken = GenerateJwtToken(tokenData.Username);
            var newRefreshToken = GenerateRefreshToken();

            // Remove old refresh token and store new one
            _refreshTokenStore.Remove(refreshToken);
            _refreshTokenStore[newRefreshToken] = (tokenData.Username, DateTime.UtcNow.AddDays(7));

            return (true, newToken, newRefreshToken, null);
        }

        private string GenerateJwtToken(string username)
        {
            var jwtKey = _configuration["Jwt:Key"];
            var jwtIssuer = _configuration["Jwt:Issuer"];
            var jwtAudience = _configuration["Jwt:Audience"];
            var jwtExpiryHours = int.Parse(_configuration["Jwt:ExpiryInHours"] ?? "24");

            var securityKey = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtKey!));
            var credentials = new SigningCredentials(securityKey, SecurityAlgorithms.HmacSha256);

            var claims = new[]
            {
                new Claim(ClaimTypes.Name, username),
                new Claim(ClaimTypes.Role, "Admin"),
                new Claim(JwtRegisteredClaimNames.Jti, Guid.NewGuid().ToString())
            };

            var token = new JwtSecurityToken(
                issuer: jwtIssuer,
                audience: jwtAudience,
                claims: claims,
                expires: DateTime.UtcNow.AddHours(jwtExpiryHours),
                signingCredentials: credentials
            );

            return new JwtSecurityTokenHandler().WriteToken(token);
        }

        private string GenerateRefreshToken()
        {
            var randomBytes = new byte[32];
            using var rng = RandomNumberGenerator.Create();
            rng.GetBytes(randomBytes);
            return Convert.ToBase64String(randomBytes);
        }
    }
}
