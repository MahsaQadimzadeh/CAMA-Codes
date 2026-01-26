using System.Text.Json.Serialization;
using Microsoft.EntityFrameworkCore;
using ParcelAssessmentService.Data;

var builder = WebApplication.CreateBuilder(args);

// Controllers + JSON (avoid cycles if any nav props slip through)
builder.Services
    .AddControllers()
    .AddJsonOptions(o =>
    {
        o.JsonSerializerOptions.ReferenceHandler = ReferenceHandler.IgnoreCycles;
    });

builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();

// DEV CORS: allow Vite on localhost (any port) + 127.0.0.1
builder.Services.AddCors(options =>
{
    options.AddPolicy("DevCors", policy =>
    {
        policy
            .SetIsOriginAllowed(origin =>
            {
                if (string.IsNullOrWhiteSpace(origin)) return false;

                // allow http://localhost:xxxx and http://127.0.0.1:xxxx
                if (origin.StartsWith("http://localhost:", StringComparison.OrdinalIgnoreCase)) return true;
                if (origin.StartsWith("http://127.0.0.1:", StringComparison.OrdinalIgnoreCase)) return true;

                return false;
            })
            .AllowAnyHeader()
            .AllowAnyMethod();
    });
});

// EF Core
builder.Services.AddDbContext<ParcelAssessmentDbContext>(options =>
{
    options.UseNpgsql(builder.Configuration.GetConnectionString("DefaultConnection"));
});

var app = builder.Build();

if (app.Environment.IsDevelopment())
{
    app.UseDeveloperExceptionPage();
    app.UseSwagger();
    app.UseSwaggerUI();
}

// IMPORTANT ORDER:
// Routing -> CORS -> Auth -> MapControllers
app.UseRouting();

app.UseCors("DevCors");

// Keep HTTPS redirection OFF if you're using http locally and in docker
// app.UseHttpsRedirection();

app.UseAuthorization();

app.MapControllers();

app.Run();
