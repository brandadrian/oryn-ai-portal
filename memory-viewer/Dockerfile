FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
WORKDIR /repo
COPY Directory.Build.props ./
COPY src/MemoryViewer.Core/MemoryViewer.Core.csproj src/MemoryViewer.Core/
COPY src/MemoryViewer.Data/MemoryViewer.Data.csproj src/MemoryViewer.Data/
COPY src/MemoryViewer.Api/MemoryViewer.Api.csproj src/MemoryViewer.Api/
RUN dotnet restore src/MemoryViewer.Api/MemoryViewer.Api.csproj
COPY src/ src/
RUN dotnet publish src/MemoryViewer.Api/MemoryViewer.Api.csproj -c Release -o /app --no-restore

FROM mcr.microsoft.com/dotnet/aspnet:10.0-alpine
WORKDIR /app
COPY --from=build /app .
ENV ASPNETCORE_HTTP_PORTS=8080
EXPOSE 8080
ENTRYPOINT ["dotnet", "MemoryViewer.Api.dll"]
