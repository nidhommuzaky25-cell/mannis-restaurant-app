namespace be.Services
{
    public interface IAuthService
    {
        Task<(bool IsSuccess, string? Token, string? Username, string? RefreshToken, string? ErrorMessage)> LoginAsync(string username, string password);
        Task<(bool IsSuccess, string? NewToken, string? NewRefreshToken, string? ErrorMessage)> RefreshTokenAsync(string refreshToken);
    }
}
