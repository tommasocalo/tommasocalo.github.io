---
layout: paper
categories: papers
permalink: papers/deepflow
id: deepflow
title: "DeepFlow: A Flow-Based Visual Programming Tool for Deep Learning Development"
authors: 
  - Tommaso Calò
  - Luigi De Russis
venue: International Conference on Intelligent User Interfaces

venue-shorthand: IUI
location: Cagliari, Italy
year: 2025
url: /papers/deepflow
pdf: /papers/25-deepflow-iui.pdf
doi: 10.1145/3708359.3712109
type: conference
figure: /images/papers/25-deepflow-iui.jpg
selected: true
feature-title: A Visual Programming Tool for Scalable Deep Learning
feature-description: A flow-based tool for designing deep learning models with hierarchical abstraction and interactive debugging.
image: /images/papers/25-deepflow-iui.jpg
thumb: /images/papers/thumbs/25-deepflow-iui.webp
featured: true
feature-order: 0
bibtex: |-

  @inproceedings{calo2025deepflow,
  author    = {Tommaso Calò and Luigi De Russis},
  title     = {DeepFlow: A Flow-Based Visual Programming Tool for Deep Learning Development},
  booktitle = {Proceedings of the 30th International Conference on Intelligent User Interfaces (IUI '25)},
  year      = {2025},
  pages     = {504--518},
  address   = {Cagliari, Italy},
  publisher = {ACM},
  doi       = {10.1145/3708359.3712109},
  url       = {https://doi.org/10.1145/3708359.3712109}
  }


---

Visual programming tools have recently been introduced to enable Deep Learning (DL) development without the need for expertise in traditional programming languages and frameworks. However, these tools often exhibit limitations in scalability for complex architectures and lack real-time debugging capabilities. This paper introduces DeepFlow, a flow-based visual programming tool (VPT) designed to address these challenges by leveraging the inherently visual nature of DL models as sequences of learnable functions. DeepFlow incorporates hierarchical abstraction mechanisms through "supernodes" to support model scalability, which is crucial for modern, complex architectures. Additionally, it introduces interactive debugging in the model design phase, allowing developers to validate network architectures before execution. We conducted a user study with 16 DL developers, involving typical DL model design tasks. We assessed DeepFlow using quantitative usability metrics, and post-task interviews to evaluate user perceptions and workflow integration across different expertise levels. Results demonstrated high usability and user satisfaction, and highlighted DeepFlow's effectiveness for rapid model iteration and as a learning aid for complex DL architectures, while also identifying areas for improvement.
