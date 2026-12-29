// The language menu closes on Escape and on a click or Tab elsewhere; <details> alone doesn't.
(function () {
    var menu = document.querySelector('.lang-menu');
    if (!menu) return;

    function closeUnless(target) {
        if (!menu.contains(target)) menu.open = false;
    }

    document.addEventListener('click', function (event) { closeUnless(event.target); });
    document.addEventListener('focusin', function (event) { closeUnless(event.target); });
    document.addEventListener('keydown', function (event) {
        if (event.key !== 'Escape' || !menu.open) return;
        menu.open = false;
        menu.querySelector('summary').focus();
    });
})();
