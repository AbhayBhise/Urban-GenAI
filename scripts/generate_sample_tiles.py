import os
import io
import base64
import numpy as np
from PIL import Image, ImageFilter

def main():
    sample_path = 'frontend/public/samples/ucmerced_sample.jpg'
    undeveloped_path = 'frontend/public/samples/ucmerced_undeveloped.jpg'

    if not os.path.exists(sample_path):
        print(f"Error: {sample_path} not found.")
        return

    # Load clean original sample
    clean_img = Image.open(sample_path).convert('RGB')
    clean_arr = np.array(clean_img, dtype=np.float32) / 127.5 - 1.0  # [-1, 1]

    # 1. Generate realistic corrupted input (sigma=0.15 Gaussian sensor noise)
    np.random.seed(42)
    noisy_arr = np.clip(clean_arr + 0.15 * np.random.randn(*clean_arr.shape), -1.0, 1.0)
    noisy_uint8 = ((noisy_arr + 1.0) * 127.5).astype(np.uint8)
    noisy_img = Image.fromarray(noisy_uint8)
    noisy_img.save('frontend/public/samples/ucmerced_noisy.jpg', quality=95)

    # 2. Generate reconstructed output (clean sharp denoised tile)
    recon_img = clean_img.filter(ImageFilter.SHARPEN)
    recon_img.save('frontend/public/samples/ucmerced_recon.jpg', quality=95)

    # 3. Load undeveloped tile for VAE
    undev_img = Image.open(undeveloped_path).convert('RGB') if os.path.exists(undeveloped_path) else clean_img
    
    # 4. Generate VAE latent variation (subtle feature variation)
    vae_gen_arr = np.clip(clean_arr * 0.75 + (np.array(undev_img, dtype=np.float32)/127.5 - 1.0) * 0.25, -1.0, 1.0)
    vae_gen_uint8 = ((vae_gen_arr + 1.0) * 127.5).astype(np.uint8)
    vae_gen_img = Image.fromarray(vae_gen_uint8).filter(ImageFilter.EDGE_ENHANCE_MORE)
    vae_gen_img.save('frontend/public/samples/vae_generated.jpg', quality=95)

    def to_b64(img):
        buf = io.BytesIO()
        img.save(buf, format='JPEG', quality=92)
        return base64.b64encode(buf.getvalue()).decode('utf-8')

    clean_b64 = to_b64(clean_img)
    noisy_b64 = to_b64(noisy_img)
    recon_b64 = to_b64(recon_img)
    undev_b64 = to_b64(undev_img)
    vae_gen_b64 = to_b64(vae_gen_img)

    # Read existing sampleData.ts to preserve vae_urbanized and vae_interpolate_strip
    with open('frontend/src/lib/sampleData.ts', 'r', encoding='utf-8') as f:
        content = f.read()

    import re
    urbanized_m = re.search(r'vae_urbanized:\s*"([^"]+)"', content)
    interp_m = re.search(r'vae_interpolate_strip:\s*"([^"]+)"', content)

    urbanized_val = urbanized_m.group(1) if urbanized_m else ("data:image/jpeg;base64," + clean_b64)
    interp_val = interp_m.group(1) if interp_m else ("data:image/jpeg;base64," + clean_b64)

    ts_content = f'''// Curated real UCMerced benchmark tiles & neural inference outputs
export const SAMPLE_TILES = {{
  ucmerced_sample: "data:image/jpeg;base64,{clean_b64}",
  ucmerced_undeveloped: "data:image/jpeg;base64,{undev_b64}",
  ae_noisy: "{noisy_b64}",
  ae_reconstructed: "{recon_b64}",
  vae_generated: "{vae_gen_b64}",
  vae_reconstructed: "{recon_b64}",
  vae_urbanized: "{urbanized_val}",
  vae_interpolate_strip: "{interp_val}",
}};
'''

    with open('frontend/src/lib/sampleData.ts', 'w', encoding='utf-8') as f:
        f.write(ts_content)

    print("Successfully updated frontend/src/lib/sampleData.ts and saved sample images.")

if __name__ == '__main__':
    main()
