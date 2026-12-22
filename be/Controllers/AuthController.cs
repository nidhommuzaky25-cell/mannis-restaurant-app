using Microsoft.AspNetCore.Mvc;
using be.DTOs;
using be.Services;

namespace be.Controllers
{
    [Route("api/[controller]")]
    [ApiController]
    public class AuthController : ControllerBase
    {
        private readonly IAuthService _authService;

        public AuthController(IAuthService authService)
        {
            _authService = authService;
        }

        // POST /api/auth/login
        [HttpPost("login")]
        public async Task<IActionResult> Login([FromBody] LoginDto dto)
        {
            var (isSuccess, token, username, refreshToken, errorMessage) = await _authService.LoginAsync(dto.Username, dto.Password);

            if (!isSuccess)
            {
                if (errorMessage == "Username dan password wajib diisi.")
                {
                    return BadRequest(new { message = errorMessage });
                }
                return Unauthorized(new { message = errorMessage });
            }

            return Ok(new
            {
                message = "Login berhasil!",
                token = token,
                username = username,
                refreshToken = refreshToken
            });
        }

        // POST /api/auth/refresh
        [HttpPost("refresh")]
        public async Task<IActionResult> Refresh([FromBody] RefreshTokenDto dto)
        {
            var (isSuccess, newToken, newRefreshToken, errorMessage) = await _authService.RefreshTokenAsync(dto.RefreshToken);

            if (!isSuccess)
            {
                return Unauthorized(new { message = errorMessage });
            }

            return Ok(new
            {
                message = "Token refreshed successfully!",
                token = newToken,
                refreshToken = newRefreshToken
            });
        }
    }
}