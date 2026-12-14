---
layout: paper
categories: papers
permalink: papers/personamap
id: personamap
title: "Mapping Personas to Text Transformations: A Taxonomy Outline for Content Adaptation"
authors:
  - Andrea Sillano
  - Luigi De Russis
  - Tommaso Calò
  - Raphaël Troncy
  - Pasquale Lisena
venue: Workshop on Responsible Use of AI Personas in Human-Centered Design and Research at the 2026 CHI Conference on Human Factors in Computing Systems
venue-shorthand: CHI WS
location: Barcelona, Spain
year: 2026
url: /papers/personamap
pdf: /papers/26-personamap-chiws.pdf
type: workshop
figure: /images/papers/26-personamap-chiws.jpg
selected: false
image: /images/papers/26-personamap-chiws.jpg
thumb: /images/papers/thumbs/26-personamap-chiws.webp
bibtex: |-

  @inproceedings{sillano2026personamap,
  author    = {Andrea Sillano and Luigi De Russis and Tommaso Calò and Raphaël Troncy and Pasquale Lisena},
  title     = {Mapping Personas to Text Transformations: A Taxonomy Outline for Content Adaptation},
  booktitle = {Proceedings of the Workshop on Responsible Use of AI Personas in Human-Centered Design and Research co-located with the ACM CHI Conference on Human Factors in Computing Systems (CHI 2026)},
  series    = {CEUR Workshop Proceedings},
  volume    = {4249},
  pages     = {14--20},
  year      = {2026},
  address   = {Barcelona, Spain},
  publisher = {CEUR-WS.org},
  url       = {https://ceur-ws.org/Vol-4249/paper3.pdf}
  }


---
Tailoring writings to specific audiences increases engagement and comprehension, and LLMs with persona-based adaptation can make this process easier and scalable. However, current systems treat personas as a black-box prompt modifier: non-expert users can specify “simplify for a beginner” or “adapt for an expert”, but cannot inspect how and what persona traits map to concrete textual edits. This opacity limits control, and prevents systematic understanding of what makes adaptations effective. We argue for decomposing persona-driven adaptation into transparent edit operations. Rather than monolithic rewrites, we outline a taxonomy that explicitly maps persona dimensions to auditable operations. Each operation becomes a traceable composition of operators, which specify personas, applied transformations, and design rationale, making adaptation choices visible and controllable.
