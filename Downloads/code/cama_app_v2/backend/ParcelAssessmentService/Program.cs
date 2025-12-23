using Microsoft.EntityFrameworkCore;
using NetTopologySuite;
using ParcelAssessmentService.Data;
using System.Text.Json.Serialization;

var builder = WebApplication.CreateBuilder(args);

// DbContext with Postgres + NetTopologySuite
builder.Services.AddDbContext<ParcelAssessmentDbContext>(options =>
{
    var conn = builder.Configuration.GetConnectionString("DefaultConnection");
    options.UseNpgsql(conn, o => o.UseNetTopologySuite());
});

// Shared geometry services
builder.Services.AddSingleton(NtsGeometryServices.Instance);

// CORS (Frontend Vite dev server)
builder.Services.AddCors(options =>
{
    options.AddPolicy("DevCors", policy =>
    {
        policy
            .WithOrigins(
                "http://localhost:5175",
                "http://127.0.0.1:5175"
            )
            .AllowAnyHeader()
            .AllowAnyMethod();
    });
});

// ✅ Controllers + JSON options (prevents cycle crashes like Parcel -> Assessments -> Parcel -> ...)
builder.Services
    .AddControllers()
    .AddJsonOptions(o =>
    {
        o.JsonSerializerOptions.ReferenceHandler = ReferenceHandler.IgnoreCycles;
        o.JsonSerializerOptions.DefaultIgnoreCondition = JsonIgnoreCondition.WhenWritingNull;
    });

// Swagger
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();

var app = builder.Build();

// Swagger (you can wrap this in if (app.Environment.IsDevelopment()) later)
app.UseSwagger();
app.UseSwaggerUI();

// Enable CORS BEFORE controllers
app.UseCors("DevCors");

app.UseHttpsRedirection();
app.UseAuthorization();

app.MapControllers();

app.Run();
