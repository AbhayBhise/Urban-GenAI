import re

def update_ch7():
    with open('report/chapters/ch7_deployment.tex', 'r', encoding='utf-8') as f:
        content = f.read()

    pattern_tab12 = r'\\begin\{table\}\[htbp\].*?\\caption\{Production REST API Endpoint Architecture\}.*?\\label\{tab:api_endpoints\}.*?\\end\{table\}'

    new_tab12 = """\\begin{table}[htbp]
\\centering
\\caption{Production Vision and Generative Inference API Endpoints}
\\label{tab:api_endpoints}
\\small
\\setlength{\\tabcolsep}{4pt}
\\begin{tabularx}{\\textwidth}{>{\\ttfamily\\raggedright\\arraybackslash}p{4.6cm} >{\\raggedright\\arraybackslash}p{2.8cm} >{\\raggedright\\arraybackslash}X}
\\toprule
\\textbf{HTTP Route} & \\textbf{Request Payload} & \\textbf{Response Description \\& Output} \\\\
\\midrule
POST /infer/ae & Multipart image file & Restored image (base64 JPEG), PSNR, SSIM, latency. \\\\
POST /infer/vae & Multipart image file & Reconstructed tile, anomaly $z$-score, KL divergence. \\\\
POST /infer/classifier & Multipart image file & Top-1 class, top-5 posterior probabilities, confidence. \\\\
POST /infer/gan & JSON \\{class, seed\\} & Synthesized aerial tile (base64), verified class. \\\\
POST /infer/diffusion & Image, class, steps & Reverse DDIM synthesized tile (base64), noise MSE. \\\\
POST /generate/plan & JSON \\{prompt, temp\\} & MiniGPT statutory zoning bylaws (PMC DCPR-2017). \\\\
GET /generate/plan/presets & None & Curated municipal prompt presets and zoning guidelines. \\\\
POST /generate/vae/random & None & Synthesizes random parcel from continuous latent manifold. \\\\
\\bottomrule
\\end{tabularx}
\\end{table}

\\begin{table}[htbp]
\\centering
\\caption{System Health, Telemetry, and Observability Endpoints}
\\label{tab:api_telemetry}
\\small
\\setlength{\\tabcolsep}{4pt}
\\begin{tabularx}{\\textwidth}{>{\\ttfamily\\raggedright\\arraybackslash}p{4.6cm} >{\\raggedright\\arraybackslash}p{2.6cm} >{\\raggedright\\arraybackslash}X}
\\toprule
\\textbf{HTTP Route} & \\textbf{Request Payload} & \\textbf{Response Description \\& Output} \\\\
\\midrule
GET /healthz & None & Kubernetes liveness probe; returns \\texttt{\\{\"status\": \"alive\"\\}}. \\\\
GET /readyz & None & Kubernetes readiness probe; verifies all 6 models loaded. \\\\
GET /metrics & None & Prometheus metrics: request counts, latencies, cache hits. \\\\
GET /status & None & Live status dictionary and health across all six models. \\\\
GET /evaluate/summary & None & Aggregated multi-model validation and test benchmarks. \\\\
GET /history/\\{model\\} & URL parameter & Epoch-by-epoch empirical loss and training dynamics. \\\\
GET /system & None & Hardware telemetry: GPU VRAM, CPU utilization, CUDA version. \\\\
\\bottomrule
\\end{tabularx}
\\end{table}"""

    content = re.sub(pattern_tab12, lambda m: new_tab12, content, flags=re.DOTALL)

    pattern_tab13 = r'\\begin\{table\}\[htbp\].*?\\caption\{In-Memory LRU Caching Latency Benchmark\}.*?\\label\{tab:cache_performance\}.*?\\end\{table\}'

    new_tab13 = """\\begin{table}[htbp]
\\centering
\\caption{In-Memory LRU Caching Latency Benchmark}
\\label{tab:cache_performance}
\\small
\\setlength{\\tabcolsep}{5pt}
\\begin{tabularx}{\\textwidth}{>{\\ttfamily\\raggedright\\arraybackslash}Xccc}
\\toprule
\\textbf{Endpoint Route} & \\textbf{Cold Miss Latency} & \\textbf{Warm Hit Latency} & \\textbf{Throughput Speedup} \\\\
\\midrule
GET /evaluate/summary & 124.50\\,ms & 0.34\\,ms & \\textbf{366$\\bm{\\times}$} \\\\
GET /evaluate/classifier & 148.20\\,ms & 0.38\\,ms & \\textbf{390$\\bm{\\times}$} \\\\
GET /history/transformer & 45.10\\,ms & 0.22\\,ms & \\textbf{205$\\bm{\\times}$} \\\\
GET /datasets & 18.40\\,ms & 0.19\\,ms & \\textbf{96$\\bm{\\times}$} \\\\
\\bottomrule
\\end{tabularx}
\\end{table}"""

    content = re.sub(pattern_tab13, lambda m: new_tab13, content, flags=re.DOTALL)

    content = content.replace(
        'summarized in Table~\\ref{tab:api_endpoints}.',
        'summarized in Table~\\ref{tab:api_endpoints} (Inference \\& Vision) and Table~\\ref{tab:api_telemetry} (Health \\& Observability).'
    )

    with open('report/chapters/ch7_deployment.tex', 'w', encoding='utf-8') as f:
        f.write(content)

    print('Updated ch7_deployment.tex successfully')

if __name__ == '__main__':
    update_ch7()
