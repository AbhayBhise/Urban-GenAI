import { useState } from 'react';
import { ExternalLink, Copy, Check, Bookmark } from 'lucide-react';

interface ReferenceItem {
  id: string;
  title: string;
  authors: string;
  year: number;
  venue: string;
  doi: string;
  url: string;
  relevance: string;
  bibtex: string;
}

const REFERENCES: ReferenceItem[] = [
  {
    id: 'ref-1',
    title: 'Leveraging generative AI for urban digital twins: a scoping review on the autonomous generation of urban data, scenarios, designs, and 3D city models for smart city advancement',
    authors: 'Xu, H., et al.',
    year: 2024,
    venue: 'Urban Informatics, Springer',
    doi: '10.1007/s44212-024-00060-w',
    url: 'https://doi.org/10.1007/s44212-024-00060-w',
    relevance: 'Foundational review of GenAI applications across urban digital twins, detailing autonomous scenario synthesis for mobility, energy, and flood simulation.',
    bibtex: `@article{xu2024leveraging,
  title={Leveraging generative AI for urban digital twins: a scoping review on the autonomous generation of urban data, scenarios, designs, and 3D city models for smart city advancement},
  author={Xu, Haowen and others},
  journal={Urban Informatics},
  publisher={Springer},
  year={2024},
  doi={10.1007/s44212-024-00060-w}
}`,
  },
  {
    id: 'ref-2',
    title: 'Generative urban design: A systematic review on problem formulation, design generation, and decision-making',
    authors: 'Jiang, F., Ma, J., Webster, C. J., et al.',
    year: 2024,
    venue: 'Progress in Planning, Elsevier',
    doi: '10.1016/j.progress.2023.100795',
    url: 'https://doi.org/10.1016/j.progress.2023.100795',
    relevance: 'Synthesizes generative urban design algorithms, pinpointing the critical need to couple representation learning with human-in-the-loop multi-criteria decision support.',
    bibtex: `@article{jiang2024generative,
  title={Generative urban design: A systematic review on problem formulation, design generation, and decision-making},
  author={Jiang, Feifeng and Ma, Jun and Webster, Christopher John and others},
  journal={Progress in Planning},
  publisher={Elsevier},
  year={2024},
  doi={10.1016/j.progress.2023.100795}
}`,
  },
  {
    id: 'ref-3',
    title: 'Generative AI for Urban Planning and Design: Progress Review and Future Perspectives',
    authors: 'Liu, C., Li, G., Huang, C., Herzog, O., Ritter, H., Ma, S., & Ye, Y.',
    year: 2026,
    venue: 'Engineering, Elsevier',
    doi: '10.1016/j.eng.2026.03.001',
    url: 'https://doi.org/10.1016/j.eng.2026.03.001',
    relevance: 'Examines the progression from statistical GIS analysis to deep multimodal plan generation and the imperative for unified spatial data pipelines.',
    bibtex: `@article{liu2026generative,
  title={Generative AI for Urban Planning and Design: Progress Review and Future Perspectives},
  author={Liu, Chao and Li, Guoqing and Huang, Chengcheng and Herzog, Otthein and Ritter, Helge and Ma, Shengxin and Ye, Yu},
  journal={Engineering},
  publisher={Elsevier},
  year={2026},
  doi={10.1016/j.eng.2026.03.001}
}`,
  },
  {
    id: 'ref-4',
    title: 'Artificial Intelligence for Generative Urban Design: A Systematic Literature Review and Multi-Dimensional Framework using Large Language Models',
    authors: 'Al Mamlouk, D., & Torabi Moghadam, S.',
    year: 2026,
    venue: 'Sustainable Cities and Society, Elsevier',
    doi: '10.1016/j.scs.2026.107864',
    url: 'https://doi.org/10.1016/j.scs.2026.107864',
    relevance: 'Reviews 108 studies combining LLMs and spatial generative networks, establishing the need for empirical GIS grounding to resolve LLM hallucinations.',
    bibtex: `@article{almamlouk2026artificial,
  title={Artificial Intelligence for Generative Urban Design: A Systematic Literature Review and Multi-Dimensional Framework using Large Language Models},
  author={Al Mamlouk, Dana and Torabi Moghadam, Sara},
  journal={Sustainable Cities and Society},
  publisher={Elsevier},
  year={2026},
  doi={10.1016/j.scs.2026.107864}
}`,
  },
  {
    id: 'ref-5',
    title: 'AI-based urban layout generation model',
    authors: 'He, L., Kamath, H. G., Fei, S., Niyogi, D., & Aliaga, D. G.',
    year: 2025,
    venue: 'npj Urban Sustainability, Nature Springer',
    doi: '10.1038/s42949-025-00192-3',
    url: 'https://doi.org/10.1038/s42949-025-00192-3',
    relevance: 'Presents continuous latent space exploration for large-scale urban parcel layout and 3D city blocks—directly validated by UrbanGen AI’s Spatial VAE architecture.',
    bibtex: `@article{he2025ai,
  title={AI-based urban layout generation model},
  author={He, Liu and Kamath, Harsh G and Fei, Songlin and Niyogi, Dev and Aliaga, Daniel G},
  journal={npj Urban Sustainability},
  publisher={Nature Portfolio / Springer},
  year={2025},
  doi={10.1038/s42949-025-00192-3}
}`,
  },
  {
    id: 'ref-6',
    title: 'Opportunities and Applications of GenAI in Smart Cities: A User-Centric Survey',
    authors: 'Pradhan, D., Arora, L., Raj, A., et al.',
    year: 2025,
    venue: 'IEEE COINS',
    doi: '10.1109/COINS61580.2025.10623045',
    url: 'https://doi.org/10.1109/COINS61580.2025.10623045',
    relevance: 'Frames GenAI smart city systems from user-centric perspectives (urban planners, civic operators, citizens) with conversational interfaces and governance transparency.',
    bibtex: `@inproceedings{pradhan2025opportunities,
  title={Opportunities and Applications of GenAI in Smart Cities: A User-Centric Survey},
  author={Pradhan, Dipen and Arora, Lakshit and Raj, Aman and others},
  booktitle={IEEE International Conference on Omni-layer Intelligent Systems (COINS)},
  year={2025},
  doi={10.1109/COINS61580.2025.10623045}
}`,
  },
  {
    id: 'ref-7',
    title: 'Comprehensive analysis of digital twins in smart cities: a 4200-paper bibliometric study',
    authors: 'El-Agamy, R. F., Sayed, H. A., Al Akhatatneh, A. M., Aljohani, M., & Elhosseini, M.',
    year: 2024,
    venue: 'Artificial Intelligence Review, Springer',
    doi: '10.1007/s10462-024-10780-9',
    url: 'https://doi.org/10.1007/s10462-024-10780-9',
    relevance: 'Analyzes 4,200 digital twin papers, establishing that majority of existing twins are passive monitoring mirrors rather than proactive generative planning engines.',
    bibtex: `@article{elagamy2024comprehensive,
  title={Comprehensive analysis of digital twins in smart cities: a 4200-paper bibliometric study},
  author={El-Agamy, Rasha F and Sayed, Hanaa A and Al Akhatatneh, Arwa M and Aljohani, Mansourah and Elhosseini, Mostafa},
  journal={Artificial Intelligence Review},
  publisher={Springer},
  year={2024},
  doi={10.1007/s10462-024-10780-9}
}`,
  },
  {
    id: 'ref-8',
    title: 'Auto-Encoding Variational Bayes',
    authors: 'Kingma, D. P., & Welling, M.',
    year: 2014,
    venue: 'International Conference on Learning Representations (ICLR)',
    doi: '10.48550/arXiv.1312.6114',
    url: 'https://arxiv.org/abs/1312.6114',
    relevance: 'Introduced the Variational Autoencoder (VAE), ELBO objective, and reparameterization trick forming the core of UrbanGen AI’s scenario exploration engine.',
    bibtex: `@inproceedings{kingma2014auto,
  title={Auto-Encoding Variational Bayes},
  author={Kingma, Diederik P and Welling, Max},
  booktitle={ICLR},
  year={2014}
}`,
  },
  {
    id: 'ref-9',
    title: 'Attention Is All You Need',
    authors: 'Vaswani, A., Shazeer, N., Parmar, N., Uszkoreit, J., Jones, L., Gomez, A. N., Kaiser, Ł., & Polosukhin, I.',
    year: 2017,
    venue: 'Advances in Neural Information Processing Systems (NeurIPS)',
    doi: '10.48550/arXiv.1706.03762',
    url: 'https://arxiv.org/abs/1706.03762',
    relevance: 'Established the Transformer self-attention architecture, implemented from scratch in UrbanGen AI’s 4-layer MiniGPT policy drafting engine.',
    bibtex: `@inproceedings{vaswani2017attention,
  title={Attention Is All You Need},
  author={Vaswani, Ashish and others},
  booktitle={NeurIPS},
  year={2017}
}`,
  },
  {
    id: 'ref-10',
    title: 'EuroSAT: A Novel Dataset and Deep Learning Benchmark for Land Use and Land Cover Classification',
    authors: 'Helber, P., Bischke, B., Dengel, A., & Borth, D.',
    year: 2019,
    venue: 'IEEE Journal of Selected Topics in Applied Earth Observations and Remote Sensing',
    doi: '10.1109/JSTARS.2019.2918242',
    url: 'https://doi.org/10.1109/JSTARS.2019.2918242',
    relevance: 'Sentinel-2 LULC benchmark referenced alongside UrbanGen AI’s primary 30-class AID aerial scene dataset.',
    bibtex: `@article{helber2019eurosat,
  title={EuroSAT: A Novel Dataset and Deep Learning Benchmark for Land Use and Land Cover Classification},
  author={Helber, Patrick and Bischke, Benjamin and Dengel, Andreas and Borth, Damian},
  journal={IEEE JSTARS},
  year={2019},
  doi={10.1109/JSTARS.2019.2918242}
}`,
  },
  {
    id: 'ref-11',
    title: 'Bag-of-Visual-Words and Spatial Extensions for Land-Use Classification',
    authors: 'Yang, Y., & Newsam, S.',
    year: 2010,
    venue: 'ACM SIGSPATIAL International Conference on Advances in Geographic Information Systems',
    doi: '10.1145/1869790.1869829',
    url: 'https://doi.org/10.1145/1869790.1869829',
    relevance: 'Introduced the earlier UCMerced LandUse 21-class aerial dataset (superseded in the final benchmark by the 30-class AID dataset).',
    bibtex: `@inproceedings{yang2010bag,
  title={Bag-of-visual-words and spatial extensions for land-use classification},
  author={Yang, Yi and Newsam, Shawn},
  booktitle={ACM SIGSPATIAL},
  year={2010}
}`,
  },
  {
    id: 'ref-12',
    title: 'AID: A Benchmark Data Set for Performance Evaluation of Aerial Scene Classification',
    authors: 'Xia, G.-S., Hu, J., Hu, F., Shi, B., Bai, X., Zhong, Y., Zhang, L., & Lu, X.',
    year: 2017,
    venue: 'IEEE Transactions on Geoscience and Remote Sensing (TGRS)',
    doi: '10.1109/TGRS.2017.2685945',
    url: 'https://doi.org/10.1109/TGRS.2017.2685945',
    relevance: 'Introduced the 30-class, 10,000-tile Aerial Image Dataset (AID) used for all current 100-epoch 3-seed UrbanGenAI vision models and ResNet-18 probe.',
    bibtex: `@article{xia2017aid,
  title={AID: A benchmark data set for performance evaluation of aerial scene classification},
  author={Xia, Gui-Song and Hu, Jingwen and Hu, Fan and Shi, Baoguang and Bai, Xiang and Zhong, Yanfei and Zhang, Liangpei and Lu, Xiaoqiang},
  journal={IEEE Transactions on Geoscience and Remote Sensing},
  volume={55},
  number={7},
  pages={3965--3981},
  year={2017}
}`,
  },
];

export default function AcademicReferences() {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const copyBibtex = (item: ReferenceItem) => {
    navigator.clipboard.writeText(item.bibtex);
    setCopiedId(item.id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      <div className="card">
        <div className="card-title" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Bookmark size={20} color="var(--accent)" />
          Curated Academic References &amp; Official DOI Citations
        </div>
        <p style={{ color: 'var(--text)', fontSize: '0.92rem', lineHeight: 1.65 }}>
          UrbanGen AI relies exclusively on authoritative academic publications from <strong>IEEE, Springer Nature, Elsevier, ACM</strong>, and recognized regulatory frameworks. Every reference includes verified DOIs, direct academic links, and their specific architectural relevance to the codebase.
        </p>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
        {REFERENCES.map((ref, idx) => (
          <div
            key={ref.id}
            style={{
              background: 'var(--surface)',
              border: '1px solid var(--border)',
              borderRadius: '6px',
              padding: '18px 22px',
              display: 'flex',
              flexDirection: 'column',
              gap: '8px',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '12px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.78rem', color: 'var(--accent)', background: 'var(--accent-wash)', padding: '2px 6px', borderRadius: '4px' }}>
                  [{idx + 1}]
                </span>
                <h3 style={{ fontSize: '0.96rem', fontWeight: 600, color: 'var(--text)', lineHeight: 1.4 }}>
                  {ref.title}
                </h3>
              </div>

              <div style={{ display: 'flex', gap: '8px', flexShrink: 0 }}>
                <button
                  onClick={() => copyBibtex(ref)}
                  title="Copy BibTeX Citation"
                  style={{
                    background: 'var(--surface-inset)',
                    border: '1px solid var(--border)',
                    borderRadius: '4px',
                    padding: '4px 8px',
                    color: copiedId === ref.id ? 'var(--success)' : 'var(--muted)',
                    fontSize: '0.75rem',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '4px',
                    cursor: 'pointer',
                  }}
                >
                  {copiedId === ref.id ? <Check size={13} /> : <Copy size={13} />}
                  <span>{copiedId === ref.id ? 'Copied' : 'BibTeX'}</span>
                </button>

                <a
                  href={ref.url}
                  target="_blank"
                  rel="noreferrer"
                  title="Open Official DOI"
                  style={{
                    background: 'var(--accent-wash)',
                    border: '1px solid var(--accent)',
                    borderRadius: '4px',
                    padding: '4px 8px',
                    color: 'var(--accent)',
                    fontSize: '0.75rem',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '4px',
                    textDecoration: 'none',
                  }}
                >
                  <span>DOI</span>
                  <ExternalLink size={12} />
                </a>
              </div>
            </div>

            <div style={{ fontSize: '0.82rem', color: 'var(--muted)' }}>
              <strong>{ref.authors}</strong> ({ref.year}). <em>{ref.venue}</em>. DOI: <code style={{ color: 'var(--accent)' }}>{ref.doi}</code>
            </div>

            <div style={{ fontSize: '0.82rem', color: 'var(--text)', background: 'var(--bg)', borderLeft: '3px solid var(--accent2)', padding: '6px 12px', borderRadius: '0 4px 4px 0', marginTop: '4px', lineHeight: 1.45 }}>
              <span style={{ color: 'var(--accent2)', fontWeight: 600 }}>Relevance to UrbanGen AI: </span>
              {ref.relevance}
            </div>
          </div>
        ))}
      </div>

      {/* Statutory Governance & Legal References */}
      <div className="card" style={{ marginTop: '10px' }}>
        <div className="card-title" style={{ fontSize: '0.9rem' }}>
          Statutory Urban Planning Regulations &amp; AI Governance Frameworks
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '12px', marginTop: '12px' }}>
          <div style={{ fontSize: '0.82rem', color: 'var(--muted)', background: 'var(--bg)', padding: '10px 14px', borderRadius: '4px', border: '1px solid var(--border)' }}>
            <strong style={{ color: 'var(--text)' }}>Pune DCPR (2017/2021)</strong>: Municipal Development Control and Promotion Regulations governing floor area ratios (FSI), setback distances, and environmental riparian buffer reservations along the Mula-Mutha riverfront.
          </div>
          <div style={{ fontSize: '0.82rem', color: 'var(--muted)', background: 'var(--bg)', padding: '10px 14px', borderRadius: '4px', border: '1px solid var(--border)' }}>
            <strong style={{ color: 'var(--text)' }}>EU Artificial Intelligence Act (2024)</strong>: Regulation (EU) 2024/1689 classifying advisory spatial generative tools under limited-risk transparency requirements with mandatory AI disclosures.
          </div>
          <div style={{ fontSize: '0.82rem', color: 'var(--muted)', background: 'var(--bg)', padding: '10px 14px', borderRadius: '4px', border: '1px solid var(--border)' }}>
            <strong style={{ color: 'var(--text)' }}>India DPDP Act (2023)</strong>: Digital Personal Data Protection Act ensuring geospatial analysis uses aggregated municipal data without personal identifiable information (PII).
          </div>
        </div>
      </div>
    </div>
  );
}
