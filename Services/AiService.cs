using IntegratedProjectTenderPlatform.Api.DTOs.AI;
using IntegratedProjectTenderPlatform.Api.Interfaces;

namespace IntegratedProjectTenderPlatform.Api.Services;

public class AiService : IAiService
{
    public async Task<OpportunityExtractionDto> ExtractOpportunityAsync(
        IFormFile file)
    {
        await Task.Delay(1000);

        return new OpportunityExtractionDto
        {
            Title = "Fourniture et installation d'un système de vidéosurveillance",
            ClientName = "Ministère de l'Éducation",
            EstimatedCost = 120000,
            ExpectedRevenue = 120000,
            Description =
                "Installation d'un système de vidéosurveillance et contrôle d'accès pour 10 établissements scolaires.",
            Status = "Open"
        };
    }
}