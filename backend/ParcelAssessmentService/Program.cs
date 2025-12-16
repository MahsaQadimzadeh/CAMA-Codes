using Microsoft.EntityFrameworkCore;
using NetTopologySuite;
using ParcelAssessmentService.Data;

var builder = WebApplication.CreateBuilder(args);

// DbContext with Postgres + NetTopologySuite
builder.Services.AddDbContext<ParcelAssessmentDbContext>(options =>
{
    var conn = builder.Configuration.GetConnectionString("DefaultConnection");
    options.UseNpgsql(conn, o => o.UseNetTopologySuite());
});

// Shared geometry services
builder.Services.AddSingleton(NtsGeometryServices.Instance);

// ✅ CORS (Frontend Vite dev server)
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

// MVC / API + Swagger
builder.Services.AddControllers();
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();

var app = builder.Build();

app.UseSwagger();
app.UseSwaggerUI();

// ✅ Enable CORS BEFORE controllers
app.UseCors("DevCors");

app.UseHttpsRedirection();
app.UseAuthorization();
app.MapControllers();

app.Run();
