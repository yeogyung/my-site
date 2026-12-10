// 사업 소개 페이지: 협력 배너의 지도 단계 애니메이션
// (step 1 → 5 순서로 연결 지점이 늘어난다. 화면에 들어왔을 때 한 번 재생)
(function () {
    var map = document.querySelector('.business-map');
    if (!map) return;

    var steps = map.querySelectorAll('.business-map__step');
    var last = steps.length;
    var STEP_MS = 700;

    function setStep(n) {
        map.setAttribute('data-step', String(n));
    }

    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce || !('IntersectionObserver' in window)) {
        setStep(last);
        return;
    }

    // 지연 로딩 이미지가 재생 도중에 비어 보이지 않도록 미리 불러온다
    steps.forEach(function (img) {
        img.loading = 'eager';
    });

    setStep(1);

    var observer = new IntersectionObserver(function (entries) {
        if (!entries[0].isIntersecting) return;
        observer.disconnect();

        var current = 1;
        var timer = setInterval(function () {
            current += 1;
            setStep(current);
            if (current >= last) clearInterval(timer);
        }, STEP_MS);
    }, { threshold: 0.4 });

    observer.observe(map);
})();

// 시니어 구인구직: 공고 슬라이더 (화면에 들어왔을 때 워밍업 후 시작)
(function () {
    var screen = document.querySelector('.business-service__screen');
    if (!screen) return;

    var cards = screen.querySelectorAll('.business-service__card');
    cards.forEach(function (img) {
        img.loading = 'eager';
    });

    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce || !('IntersectionObserver' in window)) {
        screen.classList.add('is-ready');
        return;
    }

    var observer = new IntersectionObserver(function (entries) {
        if (!entries[0].isIntersecting) return;
        observer.disconnect();
        screen.classList.add('is-ready');
    }, { threshold: 0.1 });

    observer.observe(screen);
})();