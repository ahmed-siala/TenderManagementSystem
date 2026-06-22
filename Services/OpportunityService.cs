using System.Text.Json;
using AutoMapper;
using IntegratedProjectTenderPlatform.Api.Data;
using IntegratedProjectTenderPlatform.Api.DTOs.Opportunities;
using IntegratedProjectTenderPlatform.Api.Interfaces;
using IntegratedProjectTenderPlatform.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace IntegratedProjectTenderPlatform.Api.Services;

public class OpportunityService : IOpportunityService
{
    private readonly AppDbContext _db;
    private readonly IMapper _mapper;
    private readonly IOpenAiImportService _openAiImportService;

    public OpportunityService(
    AppDbContext db,
    IMapper mapper,
    IOpenAiImportService openAiImportService)
    {
        _db = db;
        _mapper = mapper;
        _openAiImportService = openAiImportService;
    }

    public async Task<IReadOnlyList<OpportunityReadDto>> GetAllAsync(CancellationToken cancellationToken = default)
    {
        var items = await _db.Opportunities
            .AsNoTracking()
            .OrderByDescending(o => o.CreatedAt)
            .ToListAsync(cancellationToken);

        return _mapper.Map<IReadOnlyList<OpportunityReadDto>>(items);
    }

    public async Task<OpportunityReadDto?> GetByIdAsync(int id, CancellationToken cancellationToken = default)
    {
        var entity = await _db.Opportunities
            .AsNoTracking()
            .FirstOrDefaultAsync(o => o.Id == id, cancellationToken);

        return entity is null
            ? null
            : _mapper.Map<OpportunityReadDto>(entity);
    }

    public async Task<OpportunityReadDto> CreateAsync(
        CreateOpportunityRequest request,
        CancellationToken cancellationToken = default)
    {
        var entity = _mapper.Map<Opportunity>(request);

        entity.CreatedAt = DateTime.UtcNow;

        _db.Opportunities.Add(entity);

        await _db.SaveChangesAsync(cancellationToken);

        return _mapper.Map<OpportunityReadDto>(entity);
    }

    public async Task<OpportunityReadDto> UpdateAsync(
        int id,
        UpdateOpportunityRequest request,
        CancellationToken cancellationToken = default)
    {
        var entity = await _db.Opportunities
            .FirstOrDefaultAsync(o => o.Id == id, cancellationToken);

        if (entity is null)
            throw new KeyNotFoundException("Opportunity not found.");

        _mapper.Map(request, entity);

        await _db.SaveChangesAsync(cancellationToken);

        return _mapper.Map<OpportunityReadDto>(entity);
    }

    public async Task DeleteAsync(
        int id,
        CancellationToken cancellationToken = default)
    {
        var entity = await _db.Opportunities
            .FirstOrDefaultAsync(o => o.Id == id, cancellationToken);

        if (entity is null)
            throw new KeyNotFoundException("Opportunity not found.");

        _db.Opportunities.Remove(entity);

        await _db.SaveChangesAsync(cancellationToken);
    }

    public async Task<ImportOpportunityResponse> ImportAsync(
     IFormFile file,
     CancellationToken cancellationToken = default)
    {
        var aiResponse = await _openAiImportService
    .ExtractOpportunityDataAsync(file, cancellationToken);

        // Remove markdown code blocks if OpenAI returns them
        aiResponse = aiResponse
            .Replace("```json", "")
            .Replace("```", "")
            .Trim();

        Console.WriteLine("AI Response:");
        Console.WriteLine(aiResponse);

        var result = JsonSerializer.Deserialize<ImportOpportunityResponse>(
            aiResponse,
            new JsonSerializerOptions
            {
                PropertyNameCaseInsensitive = true
            });

        if (result is null)
        {
            throw new InvalidOperationException(
                "AI could not extract opportunity information.");
        }

        return result;
    }
}