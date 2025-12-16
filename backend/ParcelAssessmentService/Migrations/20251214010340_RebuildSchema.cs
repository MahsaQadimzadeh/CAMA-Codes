using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace ParcelAssessmentService.Migrations
{
    /// <inheritdoc />
    public partial class RebuildSchema : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.RenameColumn(
                name: "ImprovementValue",
                table: "Assessments",
                newName: "BuildingValue");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.RenameColumn(
                name: "BuildingValue",
                table: "Assessments",
                newName: "ImprovementValue");
        }
    }
}
