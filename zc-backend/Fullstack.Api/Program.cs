using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using System.Text;
using FullstackApi.Data;
using FullstackApi.Services;
using FullstackApi.Models;
using FullstackApi.DTOs;

var builder = WebApplication.CreateBuilder(args);

// ------------------ Database ------------------
builder.Services.AddDbContext<AppDbContext>(opt =>
    opt.UseSqlite("Data Source=app.db"));

// ------------------ Token service ------------------
builder.Services.AddScoped<TokenService>();

// ------------------ Authentication ------------------
var key = Encoding.UTF8.GetBytes("my_super_secure_long_key_here_1234567890"); 
builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(opt =>
    {
        opt.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuer = false,
            ValidateAudience = false,
            ValidateIssuerSigningKey = true,
            IssuerSigningKey = new SymmetricSecurityKey(key)
        };
    });

// ------------------ CORS ------------------
builder.Services.AddCors(options =>
{
    options.AddDefaultPolicy(policy =>
    {
        policy.WithOrigins("http://localhost:57282","http://localhost:4200", "http://localhost:5198", "http://localhost:56847") 
              .AllowAnyHeader()
              .AllowAnyMethod();
    });
});

// ------------------ Other services ------------------
builder.Services.AddAuthorization();
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();

var app = builder.Build();

// ------------------ Ensure database is created ------------------
using (var scope = app.Services.CreateScope())
{
    var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
    db.Database.EnsureCreated();
}

// ------------------ Middleware ------------------
app.UseSwagger();
app.UseSwaggerUI();

app.UseCors(); 
app.UseAuthentication();
app.UseAuthorization();

// ------------------ AUTH ------------------
app.MapPost("/register", async (User user, AppDbContext db) =>
{
    // Check if username already exists
    var exists = await db.Users.AnyAsync(u => u.Username == user.Username);
    if (exists)
        return Results.BadRequest(new { message = "Username already exists" });

    // Save new user
    await db.Users.AddAsync(user);
    await db.SaveChangesAsync();

    return Results.Ok(new { message = "User created" });
});

app.MapPost("/login", async (LoginDto dto, AppDbContext db, TokenService tokens) =>
{
    var user = await db.Users.FirstOrDefaultAsync(u =>
        u.Username == dto.Username && u.Password == dto.Password);

    if (user == null) return Results.BadRequest(new { message = "Invalid login" });

    var token = tokens.CreateToken(user);
    return Results.Ok(new { token });
});

// ------------------ BOOKS CRUD ------------------
app.MapGet("/books", async (AppDbContext db) => await db.Books.ToListAsync());
app.MapGet("/books/{id}", async (int id, AppDbContext db) =>
{
    var book = await db.Books.FindAsync(id);
    return book == null ? Results.NotFound() : Results.Ok(book);
}).RequireAuthorization();

app.MapPost("/books", async (Book book, AppDbContext db) =>
{
    await db.Books.AddAsync(book);
    await db.SaveChangesAsync();
    return Results.Ok(book);
}).RequireAuthorization();

app.MapPut("/books/{id}", async (int id, Book updated, AppDbContext db) =>
{
    var book = await db.Books.FindAsync(id);
    if (book == null) return Results.NotFound();
    book.Title = updated.Title;
    book.Author = updated.Author;
    book.Published = updated.Published;
    await db.SaveChangesAsync();
    return Results.Ok(book);
}).RequireAuthorization();

app.MapDelete("/books/{id}", async (int id, AppDbContext db) =>
{
    var book = await db.Books.FindAsync(id);
    if (book == null) return Results.NotFound();
    db.Books.Remove(book);
    await db.SaveChangesAsync();
    return Results.Ok();
}).RequireAuthorization();

// ------------------ QUOTES CRUD ------------------
app.MapGet("/quotes", async (AppDbContext db) => await db.Quotes.ToListAsync())
    .RequireAuthorization();

app.MapPost("/quotes", async (Quote q, AppDbContext db) =>
{
    await db.Quotes.AddAsync(q);
    await db.SaveChangesAsync();
    return Results.Ok(q);
}).RequireAuthorization();

app.MapPut("/quotes/{id}", async (int id, Quote updated, AppDbContext db) =>
{
    var q = await db.Quotes.FindAsync(id);
    if (q == null) return Results.NotFound();
    q.Text = updated.Text;
    await db.SaveChangesAsync();
    return Results.Ok(q);
}).RequireAuthorization();

app.MapDelete("/quotes/{id}", async (int id, AppDbContext db) =>
{
    var q = await db.Quotes.FindAsync(id);
    if (q == null) return Results.NotFound();
    db.Quotes.Remove(q);
    await db.SaveChangesAsync();
    return Results.Ok();
}).RequireAuthorization();

// ------------------ Run ------------------
app.Run();
