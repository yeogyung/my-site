// 돌봄다리 홈페이지 공통 스크립트: 헤더 메뉴(PC 하위 메뉴, 모바일 메뉴)
(function () {
    var header = document.querySelector('.site-header');
    if (!header) return;

    // PC: "사업 영역" 하위 메뉴 (hover는 CSS, 클릭·키보드는 여기서 처리)
    var subItem = header.querySelector('.gnb__item--has-sub');
    var subToggle = subItem && subItem.querySelector('.gnb__link');

    function setSub(open) {
        if (!subItem) return;
        subItem.classList.toggle('is-open', open);
        subToggle.setAttribute('aria-expanded', String(open));
    }

    if (subToggle) {
        subToggle.addEventListener('click', function () {
            setSub(!subItem.classList.contains('is-open'));
        });
    }

    // 모바일: 전체 메뉴
    var menuToggle = header.querySelector('.menu-toggle');

    function setMenu(open) {
        header.classList.toggle('is-menu-open', open);
        menuToggle.setAttribute('aria-expanded', String(open));
        menuToggle.setAttribute('aria-label', open ? '메뉴 닫기' : '메뉴 열기');
    }

    if (menuToggle) {
        menuToggle.addEventListener('click', function () {
            setMenu(!header.classList.contains('is-menu-open'));
        });
    }

    document.addEventListener('click', function (e) {
        if (subItem && !subItem.contains(e.target)) setSub(false);
        if (menuToggle && !header.contains(e.target)) setMenu(false);
    });

    document.addEventListener('keydown', function (e) {
        if (e.key !== 'Escape') return;
        setSub(false);
        if (menuToggle) setMenu(false);
    });
})();

// 헤더: 스크롤 시 그림자
(function () {
    var header = document.querySelector('.site-header');
    if (!header) return;

    function update() {
        header.classList.toggle('is-scrolled', window.scrollY > 4);
    }

    window.addEventListener('scroll', update, { passive: true });
    update();
})();

// 스크롤 등장 모션
// main 안의 각 섹션에서 제목·문단·카드·이미지 등을 찾아 화면에 들어올 때 차례로 나타나게 한다.
// 제외하려면 요소(또는 조상)에 data-no-reveal 속성을 준다.
(function () {
    var root = document.documentElement;
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (reduce || !('IntersectionObserver' in window)) {
        root.classList.add('motion-ready');
        return;
    }

    // picture는 인라인 요소라 이동(translate)이 적용되지 않으므로 안쪽 img를 대상으로 삼는다
    var BASE = 'h1,h2,h3,h4,p,li,figure,img,details,form,dl,table,blockquote,.btn,.link-arrow';
    var SKIP = 'dialog,[hidden],[data-no-reveal],.business-map';
    var STAGGER = 80;   // 같은 순간에 등장하는 요소 사이 간격(ms)
    var MAX_STEPS = 6;
    var DURATION = 800;

    function query(scope) {
        try {
            // 제목을 품은 링크(카드)는 통째로 하나의 단위
            return scope.querySelectorAll(BASE + ',a:has(h2,h3,h4)');
        } catch (e) {
            return scope.querySelectorAll(BASE);
        }
    }

    var targets = [];
    document.querySelectorAll('main section').forEach(function (section) {
        var found = Array.prototype.slice.call(query(section));
        var set = new Set(found);

        found.forEach(function (el) {
            if (el.closest(SKIP)) return;
            if (!el.offsetParent) return; // 현재 화면 크기에서 숨겨진 요소
            // 바깥쪽 요소가 이미 대상이면 안쪽은 따로 움직이지 않는다
            for (var p = el.parentElement; p && p !== section; p = p.parentElement) {
                if (set.has(p)) return;
            }
            targets.push(el);
        });
    });

    targets.forEach(function (el) {
        el.classList.add('reveal');
    });

    function show(el, delay) {
        el.style.setProperty('--reveal-delay', delay + 'ms');
        // 숨김 상태를 먼저 확정해야 전환이 시작된다. 페이지를 막 열었을 때는 숨김 상태가
        // 한 번도 계산되지 않은 채 is-in이 붙어 첫 화면이 전환 없이 나타날 수 있다.
        void el.offsetWidth;
        el.classList.add('is-in');
        // 끝나면 흔적을 지워 요소 자체의 hover 전환 등에 영향을 주지 않는다
        setTimeout(function () {
            el.classList.remove('reveal', 'is-in');
            el.style.removeProperty('--reveal-delay');
        }, delay + DURATION + 100);
    }

    var observer = new IntersectionObserver(function (entries) {
        var step = 0;
        entries.forEach(function (entry) {
            if (!entry.isIntersecting) {
                // 이미 지나친(화면 위쪽) 요소는 숨겨 둘 이유가 없다: 페이지 중간에서
                // 새로고침했거나 아래로 바로 이동한 뒤 위로 올라올 때 빈 화면이 보이지 않게 한다
                if (entry.boundingClientRect.bottom < 0) {
                    observer.unobserve(entry.target);
                    entry.target.classList.remove('reveal');
                }
                return;
            }
            observer.unobserve(entry.target);
            show(entry.target, Math.min(step, MAX_STEPS) * STAGGER);
            step += 1;
        });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.05 });

    targets.forEach(function (el) {
        observer.observe(el);
    });

    root.classList.add('motion-ready');
})();
