
using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using ParcelAssessmentService.Data;

var builder = WebApplication.CreateBuilder(args);

builder.Services
    .AddControllers()
    .AddJsonOptions(o =>
    {
        o.JsonSerializerOptions.PropertyNameCaseInsensitive = true;
        o.JsonSerializerOptions.PropertyNamingPolicy = JsonNamingPolicy.CamelCase;
    });

builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();

// DEV CORS for Vite + local testing
builder.Services.AddCors(options =>
{
    options.AddPolicy("DevCors", policy =>
    {
        policy
            .SetIsOriginAllowed(origin =>
            {
                if (string.IsNullOrWhiteSpace(origin)) return false;
                if (origin.StartsWith("http://localhost:", StringComparison.OrdinalIgnoreCase)) return true;
                if (origin.StartsWith("http://127.0.0.1:", StringComparison.OrdinalIgnoreCase)) return true;
                return false;
            })
            .AllowAnyHeader()
            .AllowAnyMethod();
    });
});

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

app.UseRouting();
app.UseCors("DevCors");

// app.UseHttpsRedirection(); // keep OFF if running http locally
app.UseAuthorization();

app.MapControllers();
app.Run();


/////////////////////////////////////////////////////////////////////////
// using System.Text.Json.Serialization;
// using Microsoft.EntityFrameworkCore;
// using ParcelAssessmentService.Data;
// using System.Text.Json;;

// var builder = WebApplication.CreateBuilder(args);

// // builder.Services
// //     .AddControllers()
// //     .AddJsonOptions(o =>
// //     {
// //         // safe if something accidentally serializes a nav graph
// //         o.JsonSerializerOptions.ReferenceHandler = ReferenceHandler.IgnoreCycles;
// //     });
// builder.Services
//     .AddControllers()
//     .AddJsonOptions(o =>
//     {
//         o.JsonSerializerOptions.PropertyNameCaseInsensitive = true;
//         o.JsonSerializerOptions.PropertyNamingPolicy = JsonNamingPolicy.CamelCase;
//     });

// builder.Services.AddEndpointsApiExplorer();
// builder.Services.AddSwaggerGen();

// // DEV CORS for Vite
// builder.Services.AddCors(options =>
// {
//     options.AddPolicy("DevCors", policy =>
//     {
//         policy
//             .SetIsOriginAllowed(origin =>
//             {
//                 if (string.IsNullOrWhiteSpace(origin)) return false;
//                 if (origin.StartsWith("http://localhost:", StringComparison.OrdinalIgnoreCase)) return true;
//                 if (origin.StartsWith("http://127.0.0.1:", StringComparison.OrdinalIgnoreCase)) return true;
//                 return false;
//             })
//             .AllowAnyHeader()
//             .AllowAnyMethod();
//     });
// });

// builder.Services.AddDbContext<ParcelAssessmentDbContext>(options =>
// {
//     options.UseNpgsql(builder.Configuration.GetConnectionString("DefaultConnection"));
// });

// var app = builder.Build();

// if (app.Environment.IsDevelopment())
// {
//     app.UseDeveloperExceptionPage();
//     app.UseSwagger();
//     app.UseSwaggerUI();
// }

// app.UseRouting();
// app.UseCors("DevCors");

// // keep OFF if you’re running http locally
// // app.UseHttpsRedirection();

// app.UseAuthorization();
// app.MapControllers();
// app.Run();
