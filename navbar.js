// Highlights the navbar link of the section in the middle of the window.
const links = document.querySelectorAll('.navbar__link[href^="#"]');

function highlight(id) {
    links.forEach((link) => {
        if (link.hash === `#${id}`) {
            link.setAttribute('aria-current', 'location');
        } else {
            link.removeAttribute('aria-current');
        }
    });
}

// The margins shrink the watched area to a line across the middle of the window.
const observer = new IntersectionObserver((entries) => {
    const entered = entries.find((entry) => entry.isIntersecting);
    if (entered) highlight(entered.target.id);
}, { rootMargin: '-50% 0px' });

links.forEach((link) => observer.observe(document.querySelector(link.hash)));
