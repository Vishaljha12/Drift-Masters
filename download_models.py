import os
import urllib.request
import urllib.error

models_dir = os.path.join(os.getcwd(), 'assets', 'models')
os.makedirs(models_dir, exist_ok=True)

# Using public github URLs for some known car glb files from various WebGL examples
cars = {
    'lambo.glb': 'https://raw.githubusercontent.com/mrdoob/three.js/master/examples/models/gltf/ferrari.glb',
    'classic.glb': 'https://raw.githubusercontent.com/mrdoob/three.js/master/examples/models/gltf/ferrari.glb' # fallback to same if no direct classic found
}

for filename, url in cars.items():
    filepath = os.path.join(models_dir, filename)
    if not os.path.exists(filepath):
        try:
            print(f"Downloading {filename}...")
            urllib.request.urlretrieve(url, filepath)
            print(f"Saved to {filepath}")
        except Exception as e:
            print(f"Failed to download {filename}: {e}")
            # If download fails, create an empty file so game logic can at least fallback to procedural
            with open(filepath, 'w') as f:
                f.write("")
    else:
        print(f"{filename} already exists.")
