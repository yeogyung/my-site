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
