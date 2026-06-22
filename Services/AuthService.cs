using IntegratedProjectTenderPlatform.Api.Configurations;
using IntegratedProjectTenderPlatform.Api.DTOs.Auth;
using IntegratedProjectTenderPlatform.Api.Helpers;
using IntegratedProjectTenderPlatform.Api.Interfaces;
using IntegratedProjectTenderPlatform.Api.Models;
using Microsoft.AspNetCore.Identity;
using Microsoft.Extensions.Options;

namespace IntegratedProjectTenderPlatform.Api.Services;

public class AuthService : IAuthService
{
    private readonly UserManager<ApplicationUser> _userManager;
    private readonly RoleManager<IdentityRole> _roleManager;
    private readonly IJwtTokenService _jwtTokenService;
    private readonly JwtSettings _jwt;

    public AuthService(
        UserManager<ApplicationUser> userManager,
        RoleManager<IdentityRole> roleManager,
        IJwtTokenService jwtTokenService,
        IOptions<JwtSettings> jwtOptions)
    {
        _userManager = userManager;
        _roleManager = roleManager;
        _jwtTokenService = jwtTokenService;
        _jwt = jwtOptions.Value;
    }

    public async Task<AuthResponse> RegisterAsync(RegisterRequest request, CancellationToken cancellationToken = default)
    {
        var existing = await _userManager.FindByEmailAsync(request.Email);
        if (existing is not null)
            throw new InvalidOperationException("Email is already registered.");

        var user = new ApplicationUser
        {
            UserName = request.Email,
            Email = request.Email,
            FullName = request.FullName,
            EmailConfirmed = true,
            CreatedAt = DateTime.UtcNow,
            IsActive = true
        };

        var result = await _userManager.CreateAsync(user, request.Password);
        if (!result.Succeeded)
            throw new InvalidOperationException(string.Join("; ", result.Errors.Select(e => e.Description)));

        var requestedRole = !string.IsNullOrWhiteSpace(request.Role)
            ? request.Role
            : request.RoleName;

        var roleToAssign = await ResolveRegistrationRoleAsync(requestedRole);
        await _userManager.AddToRoleAsync(user, roleToAssign);

        var roles = await _userManager.GetRolesAsync(user);
        var token = _jwtTokenService.CreateToken(user, roles);

        return new AuthResponse
        {
            UserId = user.Id,
            Email = user.Email!,
            FullName = user.FullName,
            Token = token,
            ExpiresAt = DateTime.UtcNow.AddMinutes(_jwt.ExpiryMinutes),
            Roles = roles
        };
    }

    public async Task<AuthResponse> LoginAsync(LoginRequest request, CancellationToken cancellationToken = default)
    {
        var user = await _userManager.FindByEmailAsync(request.Email);
        if (user is null || !user.IsActive)
            throw new UnauthorizedAccessException("Invalid credentials.");

        var valid = await _userManager.CheckPasswordAsync(user, request.Password);
        if (!valid)
            throw new UnauthorizedAccessException("Invalid credentials.");

        var roles = await _userManager.GetRolesAsync(user);
        var token = _jwtTokenService.CreateToken(user, roles);

        return new AuthResponse
        {
            UserId = user.Id,
            Email = user.Email!,
            FullName = user.FullName,
            Token = token,
            ExpiresAt = DateTime.UtcNow.AddMinutes(_jwt.ExpiryMinutes),
            Roles = roles
        };
    }

    private async Task<string> ResolveRegistrationRoleAsync(string? requestedRoleName)
    {
        var normalized = NormalizeRole(requestedRoleName);

        if (string.IsNullOrWhiteSpace(normalized))
            return await GetExistingRoleOrFallbackAsync(RoleNames.Sales);

        var mappedRole = normalized switch
        {
            "admin" => RoleNames.Admin,

            "sales" => RoleNames.Sales,
            "salesmanager" => RoleNames.Sales,
            "salesofficer" => RoleNames.Sales,

            "projectmanager" => RoleNames.ProjectManager,
            "project" => RoleNames.ProjectManager,

            "procurement" => GetProcurementRoleName(),
            "procurementofficer" => GetProcurementRoleName(),
            "purchasing" => GetProcurementRoleName(),
            "purchase" => GetProcurementRoleName(),

            _ => RoleNames.Sales
        };

        return await GetExistingRoleOrFallbackAsync(mappedRole);
    }

    private static string NormalizeRole(string? value)
    {
        if (string.IsNullOrWhiteSpace(value))
            return string.Empty;

        return value
            .Trim()
            .Replace(" ", "")
            .Replace("_", "")
            .Replace("-", "")
            .ToLowerInvariant();
    }

    private static string GetProcurementRoleName()
    {
        if (RoleNames.All.Any(r => string.Equals(r, "ProcurementOfficer", StringComparison.OrdinalIgnoreCase)))
            return RoleNames.All.First(r => string.Equals(r, "ProcurementOfficer", StringComparison.OrdinalIgnoreCase));

        if (RoleNames.All.Any(r => string.Equals(r, "Procurement", StringComparison.OrdinalIgnoreCase)))
            return RoleNames.All.First(r => string.Equals(r, "Procurement", StringComparison.OrdinalIgnoreCase));

        return RoleNames.Sales;
    }

    private async Task<string> GetExistingRoleOrFallbackAsync(string roleName)
    {
        if (await _roleManager.RoleExistsAsync(roleName))
            return roleName;

        if (await _roleManager.RoleExistsAsync(RoleNames.Sales))
            return RoleNames.Sales;

        return roleName;
    }
}