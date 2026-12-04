from transformers import CLIPModel, CLIPProcessor

name = "openai/clip-vit-base-patch32"

print("Downloading CLIP processor...")
processor = CLIPProcessor.from_pretrained(name)

print("Downloading CLIP model...")
model = CLIPModel.from_pretrained(name)
model.eval()

print("CLIP MODEL READY")
