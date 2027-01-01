// Scroll reading progress bar
const progressBar = document.getElementById("read-progress-bar");

function updateProgress() {
  const scrollTop = window.scrollY;
  const docHeight = document.documentElement.scrollHeight - window.innerHeight;
  const pct = docHeight > 0 ? Math.min(100, (scrollTop / docHeight) * 100) : 0;
  progressBar.style.width = `${pct}%`;
}

window.addEventListener("scroll", updateProgress, { passive: true });
updateProgress();

// IntersectionObserver reveal animations
const observer = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("visible");
        observer.unobserve(entry.target);
      }
    });
  },
  { threshold: 0.12 }
);

document.querySelectorAll(".reveal").forEach((el) => observer.observe(el));

// Interactive Quote Switcher
const QUOTES = [
  {
    text: "“Dream, dream, dream. Dreams transform into thoughts and thoughts result in action.”",
    source: "— Dr. A.P.J. Abdul Kalam, <em>Ignited Minds</em>",
  },
  {
    text: "“If you want to shine like a sun, first burn like a sun.”",
    source: "— Dr. A.P.J. Abdul Kalam, <em>Wings of Fire</em>",
  },
  {
    text: "“Excellence is a continuous process and not an accident.”",
    source: "— Dr. A.P.J. Abdul Kalam, <em>India 2020</em>",
  },
  {
    text: "“Learning gives creativity, creativity leads to thinking, thinking provides knowledge, knowledge makes you great.”",
    source: "— Dr. A.P.J. Abdul Kalam, <em>Address to Students</em>",
  },
];

let quoteIdx = 0;
const quoteBox = document.getElementById("quote-box");
const quoteText = document.getElementById("quote-text");
const quoteSource = document.getElementById("quote-source");
const quoteIndexLabel = document.getElementById("quote-index");

function showQuote(nextIdx) {
  quoteBox.classList.add("fading");
  setTimeout(() => {
    quoteIdx = (nextIdx + QUOTES.length) % QUOTES.length;
    quoteText.textContent = QUOTES[quoteIdx].text;
    quoteSource.innerHTML = QUOTES[quoteIdx].source;
    quoteIndexLabel.textContent = String(quoteIdx + 1);
    quoteBox.classList.remove("fading");
  }, 180);
}

document.getElementById("prev-quote").addEventListener("click", () => showQuote(quoteIdx - 1));
document.getElementById("next-quote").addEventListener("click", () => showQuote(quoteIdx + 1));

// Interactive Milestone Explorer
const MILESTONES = [
  {
    year: "1969 · Space Research",
    title: "Transferred to ISRO as Project Director of SLV-III",
    body: "After working on hovercraft and sounding rockets at INCOSPAR, Dr. Kalam moved to the Indian Space Research Organisation in 1969. He was entrusted with leading the SLV-III programme—an ambitious effort to build India's first home-grown satellite launch vehicle from scratch.",
  },
  {
    year: "1980 · Historic Launch",
    title: "Rohini RS-1 Deployed into Near-Earth Orbit",
    body: "On 18 July 1980, SLV-III successfully launched the Rohini satellite from Sriharikota, making India an exclusive member of the global space-faring club capable of indigenous orbital launches.",
  },
  {
    year: "1997 · National Honour",
    title: "Conferred the Bharat Ratna",
    body: "For his decades of leadership across ISRO and DRDO—including the Integrated Guided Missile Development Programme (Agni & Prithvi)—Dr. Kalam received India's highest civilian award in 1997.",
  },
  {
    year: "2002 – 2007 · Presidency",
    title: "11th President of India & The People's President",
    body: "Elected in 2002, Dr. Kalam opened Rashtrapati Bhavan to students, scientists, and citizens alike. He championed India Vision 2020 and spent his post-presidency years teaching across universities nationwide.",
  },
];

const milestoneBtns = document.querySelectorAll(".milestone-btn");
const detailYear = document.getElementById("detail-year");
const detailTitle = document.getElementById("detail-title");
const detailBody = document.getElementById("detail-body");

milestoneBtns.forEach((btn) => {
  btn.addEventListener("click", () => {
    const idx = Number(btn.dataset.index);
    const data = MILESTONES[idx];
    if (!data) return;

    milestoneBtns.forEach((b) => {
      const isSelected = b === btn;
      b.classList.toggle("active", isSelected);
      b.setAttribute("aria-selected", String(isSelected));
    });

    detailYear.textContent = data.year;
    detailTitle.textContent = data.title;
    detailBody.textContent = data.body;
  });
});
