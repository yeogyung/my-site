// 문의하기 페이지: 문의 유형별 추가 입력 전환, 입력 검증, 문의 전송
(function () {
    var INQUIRY_EMAIL = 'carebridges.corp@gmail.com';

    // 폼 자동 전송(Web3Forms) 액세스 키.
    // https://web3forms.com 에서 문의를 받을 메일 주소로 키를 발급받아 아래 따옴표 안에 넣으면,
    // "문의 보내기"를 누르는 즉시 그 주소로 문의 메일이 전송되고 접수 완료 화면이 나옵니다.
    // 비워 두면 방문자의 메일 앱을 여는 방식으로 동작합니다.
    // (이 키는 브라우저에 공개되어도 되는 값입니다. 정해진 메일 주소로만 전송됩니다.)
    var WEB3FORMS_KEY = '74f68b19-d1a3-4e79-8ea6-bd0cbf1aec1d';
    var WEB3FORMS_URL = 'https://api.web3forms.com/submit';

    var form = document.getElementById('contact-form');
    if (!form) return;

    var statusEl = document.getElementById('contact-status');
    var doneEl = document.getElementById('contact-done');
    var typeRadios = form.querySelectorAll('input[name="type"]');
    var extraGroups = form.querySelectorAll('[data-extra-group]');
    var requiredFields = form.querySelectorAll('.contact-field__input[required], .contact-consent__box[required]');

    // ----------------------------------------------------------------------
    // 문의 유형에 해당하는 추가 입력만 노출 (숨긴 입력은 disabled → 전송 제외)
    // ----------------------------------------------------------------------
    function syncExtraFields() {
        var checked = form.querySelector('input[name="type"]:checked');
        var active = checked ? checked.getAttribute('data-extra') : '';

        Array.prototype.forEach.call(extraGroups, function (group) {
            var on = group.getAttribute('data-extra-group') === active;
            group.hidden = !on;
            Array.prototype.forEach.call(group.querySelectorAll('input'), function (input) {
                input.disabled = !on;
            });
        });
    }

    Array.prototype.forEach.call(typeRadios, function (radio) {
        radio.addEventListener('change', syncExtraFields);
    });
    syncExtraFields();

    // ----------------------------------------------------------------------
    // 입력 검증 (오류 문구는 각 입력의 data-error)
    // ----------------------------------------------------------------------
    function errorElFor(field) {
        return document.getElementById(field.id + '-error');
    }

    function isFilled(field) {
        if (field.type === 'checkbox') return field.checked;
        return field.value.trim() !== '';
    }

    function setFieldError(field, hasError) {
        var errorEl = errorElFor(field);
        if (hasError) {
            field.setAttribute('aria-invalid', 'true');
        } else {
            field.removeAttribute('aria-invalid');
        }
        if (errorEl) {
            errorEl.textContent = hasError ? field.getAttribute('data-error') : '';
            errorEl.hidden = !hasError;
        }
    }

    function validate() {
        var firstInvalid = null;
        Array.prototype.forEach.call(requiredFields, function (field) {
            var ok = isFilled(field);
            setFieldError(field, !ok);
            if (!ok && !firstInvalid) firstInvalid = field;
        });
        if (firstInvalid) firstInvalid.focus();
        return !firstInvalid;
    }

    Array.prototype.forEach.call(requiredFields, function (field) {
        field.addEventListener(field.type === 'checkbox' ? 'change' : 'input', function () {
            if (field.hasAttribute('aria-invalid') && isFilled(field)) setFieldError(field, false);
        });
    });

    // ----------------------------------------------------------------------
    // 입력값 수집: [{ label, value }] 목록 (보이는 입력만, 화면 순서대로)
    // ----------------------------------------------------------------------
    function collectData() {
        var checked = form.querySelector('input[name="type"]:checked');
        var fields = [];

        Array.prototype.forEach.call(form.querySelectorAll('.contact-field__input'), function (input) {
            if (input.disabled) return;
            var label = form.querySelector('label[for="' + input.id + '"]');
            fields.push({
                name: input.name,
                label: label ? label.textContent.replace(/\s*\*\s*$/, '').trim() : input.name,
                value: input.value.trim()
            });
        });

        return {
            type: checked ? checked.value : '',
            fields: fields,
            consent: form.elements.consent.checked
        };
    }

    function valueOf(data, name) {
        for (var i = 0; i < data.fields.length; i++) {
            if (data.fields[i].name === name) return data.fields[i].value;
        }
        return '';
    }

    // 문의 메일 주소(mailto:) 생성 — 제목: 문의 유형 + 기관·회사명/담당자, 본문: 모든 입력 항목
    function buildMailtoUrl(data) {
        var subject = '[돌봄다리 문의] ' + data.type + ' - ' + valueOf(data, 'organization') + ' / ' + valueOf(data, 'name');

        var lines = ['문의 유형: ' + data.type];
        data.fields.forEach(function (field) {
            if (field.name === 'message') {
                lines.push('', field.label + ':', field.value, '');
            } else {
                lines.push(field.label + ': ' + (field.value || '-'));
            }
        });
        lines.push('', '개인정보 수집·이용 동의: ' + (data.consent ? '동의함' : '동의하지 않음'));

        return 'mailto:' + INQUIRY_EMAIL +
            '?subject=' + encodeURIComponent(subject) +
            '&body=' + encodeURIComponent(lines.join('\n').replace(/\r?\n/g, '\r\n'));
    }

    function openMailApp(url) {
        window.location.href = url;
    }

    // ======================================================================
    // 문의 전송
    //
    // WEB3FORMS_KEY가 있으면: 폼 내용을 Web3Forms로 보내 메일로 전달합니다.
    //   성공 → 'sent' (접수 완료 화면), 실패 → reject (전송 오류 문구, 입력 내용 유지)
    // 없으면: 방문자의 메일 앱을 내용이 채워진 상태로 엽니다. 실제 전송은 방문자가
    //   메일 앱에서 '보내기'를 눌러야 이뤄지므로 'mail-app'을 돌려주고 안내 문구만 보여줍니다.
    //
    // data = { type: 문의 유형, fields: [{ name, label, value }], consent: true }
    // ======================================================================
    function buildPayload(data) {
        var payload = {
            access_key: WEB3FORMS_KEY,
            subject: '[돌봄다리 문의] ' + data.type + ' - ' + valueOf(data, 'organization') + ' / ' + valueOf(data, 'name'),
            from_name: '돌봄다리 홈페이지 문의',
            '문의 유형': data.type
        };

        // 입력하지 않은 선택 항목은 메일에 넣지 않는다
        data.fields.forEach(function (field) {
            if (field.value) payload[field.label] = field.value;
        });

        // 연락처에 이메일을 적었으면, 받은 메일에서 '답장'을 눌렀을 때 문의자에게 바로 가도록 한다
        var contact = (valueOf(data, 'contact') || '').trim();
        if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact)) payload.replyto = contact;
        payload['개인정보 수집·이용 동의'] = data.consent ? '동의함' : '동의하지 않음';

        return payload;
    }

    function submitInquiry(data) {
        if (!WEB3FORMS_KEY) {
            return new Promise(function (resolve) {
                api.openMailApp(buildMailtoUrl(data));
                resolve('mail-app');
            });
        }

        return fetch(WEB3FORMS_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
            body: JSON.stringify(buildPayload(data))
        })
            .then(function (res) { return res.json(); })
            .then(function (json) {
                if (!json || !json.success) throw new Error('전송 실패');
                return 'sent';
            });
    }

    // ----------------------------------------------------------------------
    // 전송 결과 표시
    // ----------------------------------------------------------------------
    function showStatus(kind) {
        statusEl.classList.toggle('is-error', kind === 'error');
        statusEl.textContent = '';

        if (kind === 'error') {
            // 자동 전송이 실패해도 문의를 놓치지 않도록, 입력한 내용이 담긴 메일 링크를 함께 안내한다
            var mailLink = document.createElement('a');
            mailLink.href = buildMailtoUrl(collectData());
            mailLink.textContent = '메일로 보내기';
            statusEl.appendChild(document.createTextNode('문의를 보내지 못했습니다. 입력한 내용은 유지되며 다시 보낼 수 있습니다. 계속 안 되면 '));
            statusEl.appendChild(mailLink);
            statusEl.appendChild(document.createTextNode('를 눌러 주세요.'));
        } else if (kind === 'mail-app') {
            var link = document.createElement('a');
            link.href = 'mailto:' + INQUIRY_EMAIL;
            link.textContent = INQUIRY_EMAIL;
            statusEl.appendChild(document.createTextNode('메일 앱에 문의 내용을 담아 열었습니다. 메일 앱에서 ‘보내기’를 눌러야 문의가 전송됩니다. 메일 앱이 열리지 않으면 '));
            statusEl.appendChild(link);
            statusEl.appendChild(document.createTextNode(' 으로 보내 주세요.'));
        }
        statusEl.hidden = !kind;
    }

    function showDone() {
        // 폼과 구직자 안내 카드를 접고, 접수 완료 안내만 남긴다
        form.hidden = true;
        var seeker = document.querySelector('.contact-seeker');
        if (seeker) seeker.hidden = true;
        // 위쪽의 "문의 내용을 남겨주세요." 안내도 접어, 접수 완료 안내가 페이지의 유일한 내용이 되게 한다
        var intro = document.querySelector('.contact-intro');
        if (intro) intro.hidden = true;
        var body = document.querySelector('.contact-body');
        if (body) body.classList.add('is-done');
        doneEl.hidden = false;
        doneEl.focus({ preventScroll: true });
        window.scrollTo(0, 0);
    }

    form.addEventListener('submit', function (e) {
        e.preventDefault();
        showStatus('');
        if (!validate()) return;

        var submitBtn = form.querySelector('[type="submit"]');
        submitBtn.disabled = true;

        Promise.resolve()
            .then(function () { return api.submitInquiry(collectData()); })
            .then(function (result) {
                if (result === 'sent') {
                    showDone();
                } else {
                    showStatus('mail-app');
                }
            })
            .catch(function () {
                showStatus('error');
            })
            .then(function () {
                submitBtn.disabled = false;
            });
    });

    // 테스트·교체용으로 노출
    var api = window.DolbomContact = {
        collectData: collectData,
        buildMailtoUrl: buildMailtoUrl,
        openMailApp: openMailApp,
        buildPayload: buildPayload,
        submitInquiry: submitInquiry
    };
})();
