(() => {
    const toggle = document.getElementById('togglePassword');
    const password = document.getElementById('password');

    if (!toggle || !password) return;

    toggle.addEventListener('click', () => {
        const showing = password.type === 'password';
        password.type = showing ? 'text' : 'password';
        toggle.classList.toggle('is-on', showing);
        toggle.setAttribute('aria-pressed', String(showing));
        toggle.setAttribute('aria-label', showing ? 'Ocultar senha' : 'Mostrar senha');
        password.focus({ preventScroll: true });
    });
})();
