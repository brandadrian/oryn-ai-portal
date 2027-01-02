# Browser with access to the graphics card, for tests/browser. The version must match @playwright/test in package.json
FROM mcr.microsoft.com/playwright:v1.49.0-noble
RUN apt-get update && apt-get install -y --no-install-recommends \
  libgl1-mesa-dri libegl-mesa0 libegl1 libgbm1 mesa-vulkan-drivers libgles2 && rm -rf /var/lib/apt/lists/*
