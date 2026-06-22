using System.Net.Http.Headers;
using System.Text;
using System.Text.Json;
using IntegratedProjectTenderPlatform.Api.Configurations;
using IntegratedProjectTenderPlatform.Api.Interfaces;
using Microsoft.Extensions.Options;

namespace IntegratedProjectTenderPlatform.Api.Services;

public class OpenAiImportService : IOpenAiImportService
{
    private readonly OpenAISettings _settings;

    public OpenAiImportService(IOptions<OpenAISettings> options)
    {
        _settings = options.Value;
    }

    public async Task<string> ExtractOpportunityDataAsync(
        IFormFile file,
        CancellationToken cancellationToken = default)
    {
        using var memoryStream = new MemoryStream();

        await file.CopyToAsync(memoryStream, cancellationToken);

        var imageBytes = memoryStream.ToArray();
        var base64Image = Convert.ToBase64String(imageBytes);

        using var client = new HttpClient();

        client.DefaultRequestHeaders.Authorization =
            new AuthenticationHeaderValue("Bearer", _settings.ApiKey);

        var request = new
        {
            model = "gpt-4o",
            messages = new object[]
            {
                new
                {
                    role = "user",
                    content = new object[]
                    {
                        new
                        {
                            type = "text",
                            text = """
Analyze this tender image.

Extract all useful information.

Return ONLY valid JSON.

{
  "title": "",
  "clientName": "",
  "description": "",
  "estimatedCost": 0,
  "expectedRevenue": 0,
  "status": 0
}
"""
                        },
                        new
                        {
                            type = "image_url",
                            image_url = new
                            {
                                url = $"data:{file.ContentType};base64,{base64Image}"
                            }
                        }
                    }
                }
            },
            max_tokens = 1000
        };

        var response = await client.PostAsJsonAsync(
            "https://api.openai.com/v1/chat/completions",
            request,
            cancellationToken);

        response.EnsureSuccessStatusCode();

        var json = await response.Content.ReadAsStringAsync(cancellationToken);

        using var document = JsonDocument.Parse(json);

        return document.RootElement
            .GetProperty("choices")[0]
            .GetProperty("message")
            .GetProperty("content")
            .GetString()!;
    }
}