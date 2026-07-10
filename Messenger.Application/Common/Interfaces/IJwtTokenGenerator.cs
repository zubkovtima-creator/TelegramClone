using Messenger.Domain.Entities;

namespace Messenger.Application.Common.Interfaces;

public interface IJwtTokenGenerator
{
    string GenerateToken(User user);
}