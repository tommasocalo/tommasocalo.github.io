---
layout: paper
categories: papers
permalink: papers/sciteller
id: sciteller
title: "SciTeller: An LLM-Based Framework for Persona-Adaptive Scientific Storytelling"
authors:
  - Alex Argese
  - Andrea Sillano
  - Pasquale Lisena
  - Raphaël Troncy
  - Tommaso Calò
  - Luigi De Russis
venue: LLM4Good Workshop on Sustainable and Trustworthy Large Language Models for Personalization at the 34th ACM Conference on User Modeling, Adaptation and Personalization
venue-shorthand: UMAP WS
location: Gothenburg, Sweden
year: 2026
url: /papers/sciteller
pdf: /papers/26-sciteller-umap.pdf
type: workshop
figure: /images/papers/26-sciteller-umap.jpg
selected: false
image: /images/papers/26-sciteller-umap.jpg
thumb: /images/papers/thumbs/26-sciteller-umap.webp
bibtex: |-

  @inproceedings{argese2026sciteller,
  author    = {Alex Argese and Andrea Sillano and Pasquale Lisena and Raphaël Troncy and Tommaso Calò and Luigi De Russis},
  title     = {SciTeller: An LLM-Based Framework for Persona-Adaptive Scientific Storytelling},
  booktitle = {Joint Proceedings of the ACM UMAP 2026 Workshops co-located with the 34th ACM Conference on User Modeling, Adaptation and Personalization (UMAP 2026)},
  series    = {CEUR Workshop Proceedings},
  volume    = {4206},
  pages     = {169--188},
  year      = {2026},
  address   = {Gothenburg, Sweden},
  publisher = {CEUR-WS.org},
  url       = {https://ceur-ws.org/Vol-4206/LLM4Good-5.pdf}
  }


---
SciTeller is a modular framework for persona-adaptive scientific storytelling, transforming complete research papers into coherent narratives tailored to different audiences. By separating content planning (Splitter) from narrative realization (Storyteller), the system enables fine-grained personalization, making it particularly suitable for educational settings where explanations must adapt to different levels of expertise and learning goals. A curated dataset of 62 scientific papers paired with 190 human-written stories, enriched with persona annotations and section-level alignments, provides supervision for both outline planning and segment-level narrative generation, also reducing computational costs compared to document-level approaches. Quantitative evaluation shows that this two-stage design significantly outperforms strong single-stage baselines, yielding higher semantic alignment and improved discourse stability. This work demonstrates that separating content planning from narrative realization is a decisive design choice for faithful, controllable, and audience-adapted storytelling.
