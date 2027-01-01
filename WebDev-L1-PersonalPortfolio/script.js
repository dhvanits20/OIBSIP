// Mobile Navigation
const menuToggle = document.getElementById("menu-toggle");
const navMenu = document.getElementById("nav-menu");

menuToggle.addEventListener("click", () => {
  const isOpen = navMenu.classList.toggle("open");
  menuToggle.setAttribute("aria-expanded", String(isOpen));
});

navMenu.querySelectorAll("a").forEach((link) => {
  link.addEventListener("click", () => {
    navMenu.classList.remove("open");
    menuToggle.setAttribute("aria-expanded", "false");
  });
});

// Scroll Reveal Animations
const observer = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("visible");
        observer.unobserve(entry.target);
      }
    });
  },
  { threshold: 0.1 }
);

document.querySelectorAll(".reveal").forEach((el) => observer.observe(el));

// Projects Data & Filtering
const PROJECTS = [
  {
    title: "Suraksha Saathi AI",
    category: "Cyber & AI",
    badge: "The Maverick Effect Challenge",
    description:
      "Multilingual AI Guardian protecting first-time digital banking users from scam calls, fake UPI collect requests, phishing, and loan scams.",
    stack: ["React", "Vite", "n8n", "Google Gemini API"],
    github: "https://github.com/dhvanits20/suraksha-saathi-demo",
  },
  {
    title: "ENDGAME — Multi-Game Web & Android Platform",
    category: "Full-Stack",
    badge: "Web + Android App · Live",
    description:
      "Full-stack MERN + Kotlin Android platform executing HTML5, Java (.jar via CheerpJ WebAssembly), Python (.py via Pyodide), and 3D (.obj/.mtl via Three.js) games in a sandboxed runtime with JWT/Bcrypt RBAC.",
    stack: ["MongoDB", "Express", "React", "Node.js", "WebAssembly", "Kotlin"],
    github: "https://github.com/dhvanits20/UDP-Project",
    live: "https://endgame-web-production.up.railway.app",
    video: "https://www.youtube.com/watch?v=x1YNjpxUjss",
  },
  {
    title: "For-Papa — Memory & Media App",
    category: "Full-Stack",
    badge: "Production Deployed",
    description:
      "Containerized full-stack web application featuring asynchronous FastAPI endpoints, MongoDB persistence, JWT/Bcrypt auth, and Cloudinary media storage.",
    stack: ["FastAPI", "MongoDB", "React", "Tailwind CSS", "Docker"],
    github: "https://github.com/dhvanits20/for-papa",
    live: "https://for-papa.vercel.app",
  },
  {
    title: "The Sentinel Rail-Grid",
    category: "Research & Hackathons",
    badge: "ICMOTARSS-2026 Paper & Poster",
    description:
      "Co-authored and presented an AI-Vision and Long-Range RFID framework for autonomous ticket verification and passenger safety at LJK University & IFERP Academy.",
    stack: ["AI-Vision", "Long-Range RFID", "Smart Systems"],
    github: "https://github.com/dhvanits20/paper-poster",
  },
  {
    title: "LJ University Placement & IT Portal",
    category: "Full-Stack",
    badge: "LJICA Internship Deliverable",
    description:
      "Designed, built, and maintained the live Placement & IT portal along with admissions workflow automation and Power BI analytics.",
    stack: ["PHP", "Laravel", "HTML5", "CSS3", "Power BI"],
    live: "https://ljku.edu.in/website-placement-home",
  },
  {
    title: "Oasis Infobyte SIP Portfolio & Web Suite",
    category: "Full-Stack",
    badge: "Oasis Infobyte Internship",
    description:
      "Collection of production-grade Level 1 & Level 2 web apps including a SaaS landing page, thermal converter, scientific calculator, and SHA-256 auth system.",
    stack: ["HTML5", "CSS3", "Vanilla JS", "Web Crypto"],
    github: "https://github.com/dhvanits20/OIBSIP",
  },
];

const projectsGrid = document.getElementById("projects-grid");
const filterBtns = document.querySelectorAll(".filter-btn");

function renderProjects(filter = "All") {
  const list = filter === "All" ? PROJECTS : PROJECTS.filter((p) => p.category === filter);
  projectsGrid.innerHTML = "";

  list.forEach((p) => {
    const card = document.createElement("article");
    card.className = "project-card";

    const linksHtml = [
      p.github ? `<a href="${p.github}" target="_blank" rel="noopener noreferrer">Repository &rarr;</a>` : "",
      p.live ? `<a href="${p.live}" target="_blank" rel="noopener noreferrer">Live Site &rarr;</a>` : "",
      p.video ? `<a href="${p.video}" target="_blank" rel="noopener noreferrer">Video Demo &rarr;</a>` : "",
    ]
      .filter(Boolean)
      .join("");

    card.innerHTML = `
      <div>
        <span class="project-badge">${p.badge}</span>
        <h3>${p.title}</h3>
        <p>${p.description}</p>
      </div>
      <div>
        <div class="tags" style="margin-bottom: 1rem;">
          ${p.stack.map((t) => `<span>${t}</span>`).join("")}
        </div>
        <div class="project-links">${linksHtml}</div>
      </div>
    `;
    projectsGrid.appendChild(card);
  });
}

filterBtns.forEach((btn) => {
  btn.addEventListener("click", () => {
    filterBtns.forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    renderProjects(btn.dataset.filter);
  });
});

renderProjects("All");

// Top Curated LinkedIn Certifications
const CERTIFICATES = [
  {
    title: "Gen AI: Unlock Foundational Concepts",
    issuer: "Google Cloud Security",
    date: "Jan 2027",
    id: "Credential ID: 30741362",
    url: "https://www.skills.google/public_profiles/13a75011-054f-49fd-8861-90f63284cfd0/badges/30741362",
  },
  {
    title: "Claude Academy: Claude 101",
    issuer: "Anthropic",
    date: "Jan 2027",
    id: "Credential ID: ee5a60f972d0a2c91a1ad0aa39f43c3c",
    url: "https://academy.claude.com/verify/ee5a60f972d0a2c91a1ad0aa39f43c3c",
  },
  {
    title: "CODEAPEX — Hackathon",
    issuer: "LJ University",
    date: "Aug 2026",
    id: "Hackathon Certificate",
    url: "https://github.com/dhvanits20/my-certificates/blob/master/CODEAPEX_2026.jpg",
  },
  {
    title: "ARENA 2026 — Techathon",
    issuer: "IMS Ahmedabad",
    date: "Aug 2026",
    id: "Techathon Certificate",
    url: "https://github.com/dhvanits20/my-certificates/blob/master/ARENA_2026_Techathon.jpg",
  },
  {
    title: "Introduction to Cyber Security",
    issuer: "Simplilearn",
    date: "Jun 2025",
    id: "Credential ID: 8510358",
    url: "https://certificates.simplicdn.net/share/8510358_88751071750947810475.pdf",
  },
  {
    title: "Generative AI & Accelerated Computing",
    issuer: "NVIDIA Deep Learning Institute",
    date: "Verified Credential",
    id: "NVIDIA DLI Certificate",
    url: "https://www.linkedin.com/in/dhvanitshah-/details/certifications/",
  },
];

const certsGrid = document.getElementById("certs-grid");
CERTIFICATES.forEach((cert) => {
  const card = document.createElement("article");
  card.className = "cert-card";
  card.innerHTML = `
    <div>
      <span class="cert-meta">${cert.issuer} &middot; ${cert.date}</span>
      <h3>${cert.title}</h3>
      <p class="cert-id">${cert.id}</p>
    </div>
    <a href="${cert.url}" target="_blank" rel="noopener noreferrer" class="cert-link">View Credential &rarr;</a>
  `;
  certsGrid.appendChild(card);
});
