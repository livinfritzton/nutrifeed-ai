import io
import json
from pathlib import Path
from functools import lru_cache

import torch
from PIL import Image
from transformers import CLIPModel, CLIPProcessor
from fastapi import APIRouter, UploadFile, File, HTTPException

router = APIRouter(prefix="/v1", tags=["AI Recognition"])

MODEL = "openai/clip-vit-base-patch32"
DATA = Path(__file__).resolve().parents[1] / "data"

@lru_cache(maxsize=1)
def load_model():
    processor = CLIPProcessor.from_pretrained(
        MODEL, local_files_only=True
    )
    model = CLIPModel.from_pretrained(
        MODEL,
        local_files_only=True,
        use_safetensors=False
    )
    model.eval()
    return processor, model

@router.post("/scan")
def scan_feed(file: UploadFile = File(...)):
    raw = file.file.read(8 * 1024 * 1024 + 1)

    if len(raw) > 8 * 1024 * 1024:
        raise HTTPException(413, "Image exceeds 8 MB")

    try:
        image = Image.open(io.BytesIO(raw))
        if image.width * image.height > 25000000:
            raise ValueError("Image too large")
        image = image.convert("RGB")
        image.thumbnail((1024, 1024))
    except Exception:
        raise HTTPException(400, "Invalid or oversized image")

    catalog = json.loads(
        (DATA / "reference" / "feed_ingredients.json")
        .read_text(encoding="utf-8-sig")
    )["ingredients"]

    guide = json.loads(
        (DATA / "feed_visual_id.json")
        .read_text(encoding="utf-8-sig")
    )

    visual = {x["id"]: x for x in guide["feeds"]}

    prompts = []

    for item in catalog:
        v = visual.get(item["id"], {})
        prompts.append(
            f"A photograph of {item['name_en']} livestock feed. "
            f"{v.get('appearance', '')} "
            f"{v.get('colour', '')}"
        )

    prompts.append("A photograph unrelated to livestock feed")

    processor, model = load_model()

    inputs = processor(
        text=prompts,
        images=image,
        return_tensors="pt",
        padding=True,
        truncation=True
    )

    with torch.inference_mode():
        output = model(**inputs)
        scores = output.logits_per_image[0]
        indices = scores.argsort(descending=True).tolist()

    candidates = []

    if indices[0] != len(catalog):
        for index in indices:
            if index >= len(catalog):
                continue

            item = catalog[index]

            candidates.append({
                "ingredient_id": item["id"],
                "name": item["name_en"],
                "rank": len(candidates) + 1
            })

            if len(candidates) == 3:
                break

    return {
        "ingredient_id": None,
        "candidates": candidates,
        "observations": [
            "Experimental AI visual matching.",
            "Confirm the ingredient manually.",
            "Nutrients and feed safety cannot be measured from this image."
        ],
        "quality_status": "unreviewed",
        "needs_farmer_confirmation": True,
        "model": "CLIP ViT-B/32"
    }
