using AutoMapper;
using IntegratedProjectTenderPlatform.Api.Data;
using IntegratedProjectTenderPlatform.Api.DTOs.Procurement;
using IntegratedProjectTenderPlatform.Api.Interfaces;
using IntegratedProjectTenderPlatform.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace IntegratedProjectTenderPlatform.Api.Services;

public class ProcurementRequestService : IProcurementRequestService
{
    private readonly AppDbContext _db;
    private readonly IMapper _mapper;

    public ProcurementRequestService(AppDbContext db, IMapper mapper)
    {
        _db = db;
        _mapper = mapper;
    }

    public async Task<IReadOnlyList<ProcurementRequestReadDto>> GetAllAsync(CancellationToken cancellationToken = default)
    {
        var items = await _db.ProcurementRequests
            .AsNoTracking()
            .Include(p => p.RequestedByUser)
            .OrderByDescending(p => p.RequestDate)
            .ToListAsync(cancellationToken);

        return _mapper.Map<IReadOnlyList<ProcurementRequestReadDto>>(items);
    }

    public async Task<ProcurementRequestReadDto?> GetByIdAsync(int id, CancellationToken cancellationToken = default)
    {
        var entity = await _db.ProcurementRequests
            .AsNoTracking()
            .Include(p => p.RequestedByUser)
            .FirstOrDefaultAsync(p => p.Id == id, cancellationToken);

        return entity is null ? null : _mapper.Map<ProcurementRequestReadDto>(entity);
    }

    public async Task<ProcurementRequestReadDto> CreateAsync(
        string requestedByUserId,
        CreateProcurementRequestDto request,
        CancellationToken cancellationToken = default)
    {
        var userExists = await _db.Users.AnyAsync(u => u.Id == requestedByUserId, cancellationToken);
        if (!userExists)
            throw new InvalidOperationException("User not found.");

        var entity = _mapper.Map<ProcurementRequest>(request);
        entity.RequestedByUserId = requestedByUserId;
        entity.RequestDate = request.RequestDate ?? DateTime.UtcNow;

        _db.ProcurementRequests.Add(entity);
        await _db.SaveChangesAsync(cancellationToken);

        await _db.Entry(entity).Reference(p => p.RequestedByUser).LoadAsync(cancellationToken);

        return _mapper.Map<ProcurementRequestReadDto>(entity);
    }

    public async Task<ProcurementRequestReadDto> UpdateAsync(
        int id,
        UpdateProcurementRequestDto request,
        CancellationToken cancellationToken = default)
    {
        var entity = await _db.ProcurementRequests
            .Include(p => p.RequestedByUser)
            .FirstOrDefaultAsync(p => p.Id == id, cancellationToken);

        if (entity is null)
            throw new KeyNotFoundException("Procurement request not found.");

        _mapper.Map(request, entity);

        await _db.SaveChangesAsync(cancellationToken);

        return _mapper.Map<ProcurementRequestReadDto>(entity);
    }

    public async Task<ProcurementRequestReadDto> ChangeStatusAsync(
        int id,
        ChangeProcurementStatusRequest request,
        CancellationToken cancellationToken = default)
    {
        var entity = await _db.ProcurementRequests
            .Include(p => p.RequestedByUser)
            .FirstOrDefaultAsync(p => p.Id == id, cancellationToken);

        if (entity is null)
            throw new KeyNotFoundException("Procurement request not found.");

        entity.Status = request.Status;

        await _db.SaveChangesAsync(cancellationToken);

        return _mapper.Map<ProcurementRequestReadDto>(entity);
    }

    public async Task DeleteAsync(int id, CancellationToken cancellationToken = default)
    {
        var entity = await _db.ProcurementRequests.FirstOrDefaultAsync(p => p.Id == id, cancellationToken);

        if (entity is null)
            throw new KeyNotFoundException("Procurement request not found.");

        _db.ProcurementRequests.Remove(entity);
        await _db.SaveChangesAsync(cancellationToken);
    }
}