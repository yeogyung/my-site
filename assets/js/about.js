// 회사 소개: 인증·지식재산권 서류 확대 보기
// [data-doc-group] 링크의 data-doc-title / -subtitle / -date 와 href(서류 이미지)를 읽어
// 같은 그룹끼리 이전/다음으로 넘겨 봅니다.
(function () {
    var dialog = document.getElementById('about-doc');
    if (!dialog || typeof dialog.showModal !== 'function') return; // 미지원 브라우저는 이미지 링크로 열림

    var links = Array.prototype.slice.call(document.querySelectorAll('a[data-doc-group]'));
    if (!links.length) return;

    var title = dialog.querySelector('.about-doc__title');
    var subtitle = dialog.querySelector('.about-doc__subtitle');
    var date = dialog.querySelector('.about-doc__date');
    var image = dialog.querySelector('.about-doc__image');
    var nav = dialog.querySelector('.about-doc__nav');
    var count = dialog.querySelector('.about-doc__count');
    var prevBtn = dialog.querySelector('.about-doc__prev');
    var nextBtn = dialog.querySelector('.about-doc__next');
    var closeBtn = dialog.querySelector('.about-doc__close');

    var pages = [];
    var index = 0;
    var opener = null;

    function render() {
        var page = pages[index];
        var data = page.dataset;

        title.textContent = data.docTitle || '';
        subtitle.textContent = data.docSubtitle || '';
        date.textContent = data.docDate ? '등록일 ' + data.docDate : '';
        date.hidden = !data.docDate;

        image.src = page.getAttribute('href');
        image.alt = [data.docTitle, data.docSubtitle].filter(Boolean).join(' · ') + ' 공개용 원문';

        nav.hidden = pages.length < 2;
        count.textContent = (index + 1) + ' / ' + pages.length;
        prevBtn.disabled = index === 0;
        nextBtn.disabled = index === pages.length - 1;
    }

    function go(step) {
        var next = index + step;
        if (next < 0 || next >= pages.length) return;
        var hadFocus = document.activeElement === prevBtn || document.activeElement === nextBtn;
        index = next;
        render();
        // 끝 페이지에서 버튼이 사라지면 포커스를 남은 버튼으로 옮김
        if (hadFocus && document.activeElement.disabled) {
            (prevBtn.disabled ? nextBtn : prevBtn).focus();
        }
    }

    function open(link) {
        opener = link;
        pages = links.filter(function (item) {
            return item.dataset.docGroup === link.dataset.docGroup;
        });
        index = pages.indexOf(link);
        render();
        document.documentElement.classList.add('about-doc-open');
        dialog.showModal();
    }

    links.forEach(function (link) {
        link.addEventListener('click', function (e) {
            if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return; // 새 탭으로 열기는 그대로
            e.preventDefault();
            open(link);
        });
    });

    closeBtn.addEventListener('click', function () {
        dialog.close();
    });

    prevBtn.addEventListener('click', function () {
        go(-1);
    });

    nextBtn.addEventListener('click', function () {
        go(1);
    });

    // 배경(패널 바깥) 클릭으로 닫기
    dialog.addEventListener('click', function (e) {
        if (e.target === dialog) dialog.close();
    });

    dialog.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowLeft') go(-1);
        if (e.key === 'ArrowRight') go(1);
    });

    // Esc 닫기는 <dialog> 기본 동작
    dialog.addEventListener('close', function () {
        document.documentElement.classList.remove('about-doc-open');
        if (opener) opener.focus();
        opener = null;
    });
})();

// 지표 숫자 카운트업 (화면에 들어올 때 한 번)
(function () {
    var numbers = document.querySelectorAll('.about-metric__number');
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!numbers.length || reduce || !('IntersectionObserver' in window)) return;

    var DURATION = 1400;

    function run(el) {
        var target = parseInt(el.textContent, 10);
        if (isNaN(target)) return;
        var start = null;

        function frame(now) {
            if (start === null) start = now;
            var t = Math.min((now - start) / DURATION, 1);
            var eased = 1 - Math.pow(1 - t, 3);
            el.textContent = String(Math.round(target * eased));
            if (t < 1) requestAnimationFrame(frame);
        }

        el.textContent = '0';
        requestAnimationFrame(frame);
    }

    var observer = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
            if (!entry.isIntersecting) return;
            observer.unobserve(entry.target);
            run(entry.target);
        });
    }, { threshold: 0.6 });

    numbers.forEach(function (el) {
        el.style.fontVariantNumeric = 'tabular-nums';
        observer.observe(el);
    });
})();
