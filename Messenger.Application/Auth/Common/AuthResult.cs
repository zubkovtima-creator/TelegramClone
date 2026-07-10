using System;

namespace Messenger.Application.Auth.Common;

public class AuthResult
{
    public Guid Id { get; set; }
    public string Username { get; set; } = null!;
    public string Email { get; set; } = null!;
    public string Token { get; set; } = null!;
}