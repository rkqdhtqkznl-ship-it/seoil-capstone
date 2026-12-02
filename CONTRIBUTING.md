# 협업 규칙 (브랜치 전략 · 커밋 · PR · 코드 리뷰)

DEV 2인(이동현, 오황익)이 같은 저장소(`jungnang-safety`)에서 동시에 개발하므로, 충돌을 줄이고 누가 무엇을 했는지 GitHub 기록에 남기기 위한 규칙입니다.
방식은 **Git Flow를 간단하게 줄인 형태**(main / develop / feature)를 사용합니다.

---

## 1. 브랜치 전략

```text
main        ● ─────────────────────────●──────────●   제출·배포 기준 (보호됨, PR로만 변경)
             \                          ↑ PR(merge)  ↑
develop       ●──●──────●──────●────────●────────────●   통합 브랜치 (보호됨, PR로만 변경)
                  \    ↑ PR(squash)
feature/…          ●──●                                   기능 하나당 브랜치 하나
```

| 브랜치 | 용도 | 직접 push | 만드는 곳 → 합치는 곳 |
|---|---|---|---|
| `main` | 중간·최종 제출, Vercel 배포 기준. 항상 실행 가능한 상태 | 금지 | `develop` → `main` (PR) |
| `develop` | 개발 중인 기능을 모아 통합·테스트 | 금지 | `feature/*`, `fix/*` → `develop` (PR) |
| `feature/RGN2-번호-이름` | 새 기능 개발 | 본인 브랜치만 가능 | `develop` 에서 분기 |
| `fix/RGN2-번호-이름` | 버그 수정 | 본인 브랜치만 가능 | `develop` 에서 분기 |
| `hotfix/이름` | `main` 의 긴급 수정 (드물게 사용) | 본인 브랜치만 가능 | `main` 에서 분기 → `main` 과 `develop` 모두에 PR |

**브랜치 이름 규칙**
- 소문자 영어와 숫자, 하이픈(`-`)만 사용하고, 앞에 Jira 번호를 붙입니다. 예) `feature/RGN2-31-map-grid`, `fix/RGN2-40-report-save`
- 문서만 바꿀 때도 `feature/RGN2-번호-docs-…` 처럼 같은 형식을 씁니다.

**담당 구분 (충돌을 줄이기 위한 기본 원칙)**
| 담당 | 주로 건드리는 곳 |
|---|---|
| 이동현 (프론트엔드·지도) | `frontend/src/` 의 화면·컴포넌트·지도 |
| 오황익 (DB·Supabase) | `frontend/supabase/`, `frontend/src/lib/schema.js`·`api.js`, DB 테이블 |

같은 파일을 둘이 동시에 고쳐야 할 때는 작업 전에 메신저로 미리 알립니다.

---

## 2. 작업 흐름 (매번 이 순서)

```bash
# 1) develop 최신화 후 브랜치 만들기
git switch develop
git pull origin develop
git switch -c feature/RGN2-31-map-grid

# 2) 작업하고 작은 단위로 커밋
git add frontend/src/components/RiskMap.jsx
git commit -m "feat(map): 100m 위험도 격자 표시 (RGN2-31)"

# 3) PR 올리기 전에 develop 을 다시 합쳐서 충돌 해결
git fetch origin
git merge origin/develop        # 충돌이 나면 내 브랜치에서 해결 후 커밋

# 4) 올리기 → GitHub 에서 develop 대상으로 PR 생성
git push -u origin feature/RGN2-31-map-grid
```

- 한 PR은 **한 가지 목적**만 담습니다. 가능하면 변경 400줄 이내로 나눕니다.
- 작업하는 동안 `develop` 에 새 내용이 올라오면 위 3번을 자주 반복해서 충돌이 커지지 않게 합니다.
- **하지 말 것**: `main`·`develop` 에 직접 push, `git push --force`(본인 feature 브랜치 제외), `.env`·키·`node_modules` 커밋.

---

## 3. 커밋 메시지

```text
<type>(<scope>): <요약 50자 이내>  (RGN2-번호)
```

| type | 쓰는 경우 | | type | 쓰는 경우 |
|---|---|---|---|---|
| `feat` | 새 기능 | | `refactor` | 동작 변화 없는 코드 정리 |
| `fix` | 버그 수정 | | `test` | 테스트 추가·수정 |
| `docs` | 문서 | | `chore` | 설정·패키지 등 기타 |
| `style` | 공백·포맷 (동작 변화 없음) | | `ci` | GitHub Actions 등 자동화 |

- scope 는 선택입니다: `map`, `report`, `db`, `ui`, `docs`
- 예) `fix(report): 메모 없이 제보할 때 저장 오류 수정 (RGN2-40)`
- 한 커밋에는 한 가지 변경만 담습니다. "수정", "작업중" 같은 메시지는 쓰지 않습니다.
- 커밋 메시지 틀을 쓰려면 한 번만: `git config commit.template .gitmessage.txt`

---

## 4. Pull Request 규칙

1. **대상 브랜치**: 기능·수정은 `develop`, 제출·배포 시점에만 `develop` → `main`
2. **제목**: `[RGN2-번호] type: 요약` 예) `[RGN2-31] feat: 100m 위험도 격자 표시`
3. **본문**: PR 템플릿(`.github/pull_request_template.md`)의 항목을 모두 채웁니다. 화면이 바뀌면 스크린샷을 붙입니다.
4. **Draft PR**: 작업 중에 의견이 필요하면 Draft 로 올리고, 끝나면 "Ready for review" 로 바꿉니다.
5. **PR 올리기 전 체크**: `cd frontend && npm run build` 와 `node --test` 가 통과하는지 확인합니다. (GitHub Actions 가 같은 검사를 자동으로 실행합니다.)

### 머지 조건 (모두 충족해야 머지)
- [ ] **상대 DEV 1명 이상의 승인(Approve)** — 본인이 쓴 PR은 본인이 승인할 수 없습니다.
- [ ] GitHub Actions `build` 검사 통과
- [ ] 리뷰 코멘트(대화)를 모두 해결(Resolve)
- [ ] 최신 `develop` 과 충돌 없음

### 머지 방법
| 상황 | 방법 | 이유 |
|---|---|---|
| `feature/*`, `fix/*` → `develop` | **Squash and merge** | 기능 하나가 커밋 하나로 남아 기록이 깔끔하고, 작성자(기여자)가 그대로 기록됩니다 |
| `develop` → `main` | **Create a merge commit** | 스프린트 단위 이력을 그대로 보존합니다 |

- 머지는 **PR 작성자**가 승인을 받은 뒤 직접 합니다. 머지 후에는 브랜치를 삭제합니다(`Delete branch`).
- `main` 으로 합치기 전에는 두 사람이 `develop` 에서 화면을 한 번씩 실행해 확인합니다.

---

## 5. 코드 리뷰 규칙

- **리뷰어**: PR 작성자가 아닌 다른 DEV. (`CODEOWNERS` 로 자동 요청됩니다.)
- **시간**: 요청을 받은 날 안에 1차 리뷰를 남깁니다. 급하면 메신저로 알립니다.
- **방식**: 칭찬과 질문을 섞고, 수정 요청은 이유와 대안을 함께 적습니다. 사람이 아니라 코드를 평가합니다.
- **코멘트 표시**: `[필수]` 반드시 고쳐야 함 / `[제안]` 고쳐도 되고 안 고쳐도 됨 / `[질문]` 이유가 궁금함

**리뷰어 체크리스트**
- [ ] PR 설명대로 동작하는가 (브랜치를 받아 실제로 실행해 봤는가)
- [ ] 기획서·설계서의 기능(FR)과 시안(S-01~S-05)에 맞는가
- [ ] `.env`, API 키, 비밀번호가 들어 있지 않은가
- [ ] 로딩·오류·데이터 없음 같은 예외 상황을 처리했는가
- [ ] 읽기 쉬운 이름과 구조인가, 불필요한 코드·콘솔 로그가 남아 있지 않은가
- [ ] DB 테이블·컬럼을 바꿨다면 상대방(DB 담당)과 합의했고 SQL이 문서에 있는가

**승인 후 수정이 생기면**: 새 커밋이 올라오면 기존 승인은 취소됩니다(자동). 다시 확인 후 승인합니다.

---

## 6. 저장소 설정 (관리자 1회)

> 저장소 관리자(저장소 주인)가 한 번만 합니다. 설정 화면은 GitHub 에서 **Settings** 탭에 있습니다.

### 6-1. 브랜치 만들기
```bash
git switch main && git pull origin main
git switch -c develop
git push -u origin develop
```
GitHub 저장소 → Settings → General → **Default branch** 는 `main` 으로 둡니다. (이미 있는 `local` 브랜치가 있으면 용도를 팀원과 확인한 뒤 `develop` 으로 이름을 바꾸거나 삭제합니다.)

### 6-2. 머지 방식 제한 (Settings → General → Pull Requests)
- ✅ Allow squash merging / ✅ Allow merge commits / ❌ Allow rebase merging
- ✅ Automatically delete head branches

### 6-3. 브랜치 보호 규칙
Settings → **Rules → Rulesets → New ruleset → Import a ruleset** 에서 `.github/rulesets/main-protection.json`, `.github/rulesets/develop-protection.json` 을 차례로 가져옵니다. (가져온 뒤 화면에서 "Active" 인지 확인)

직접 만들 때의 설정은 아래와 같습니다. (`main`, `develop` 각각)

| 항목 | 값 |
|---|---|
| Restrict deletions | ✅ |
| Block force pushes | ✅ |
| Require a pull request before merging | ✅ (승인 1명, 새 커밋 시 기존 승인 취소, 대화 해결 필수) |
| Require status checks to pass | ✅ `build` (브랜치를 최신 상태로 유지) |

> ⚠️ **GitHub 요금제 제한**: 무료(Free) 계정에서는 **공개(public) 저장소에서만** 브랜치 보호 규칙을 쓸 수 있고, 비공개(private) 저장소는 GitHub Pro 이상이 필요합니다. 설정 화면에 "Upgrade to GitHub Pro or make this repository public" 같은 문구가 나오면 아래 중 하나를 선택하세요.
> 1. **GitHub Education(학생 혜택)** 을 신청해 Pro 로 쓰기
> 2. 저장소를 **공개**로 전환 (그 전에 `.env`·키가 커밋 기록에 없는지 확인)
> 3. 규칙을 **팀 약속으로 지키고** CI(`build`)와 PR 리뷰 기록으로 증빙 (이 경우 `main`·`develop` 직접 push 금지를 스스로 지킵니다)

### 6-3. 협업자와 CI
- Settings → Collaborators → 상대 DEV 를 초대하고 **Write** 권한을 줍니다. (초대 메일을 수락해야 합니다.)
- `.github/workflows/ci.yml` 이 `develop`·`main` 으로 가는 PR과 push 에서 `npm ci` → `node --test` → `npm run build` 를 자동 실행합니다.
- Vercel 을 연결했다면 Production Branch 를 `main` 으로 지정합니다.

---

## 7. 문서·증빙

- 이 문서는 저장소 최상위 `CONTRIBUTING.md` 에 있고, README 에서 링크합니다.
- 완료 조건 확인표와 증빙 방법은 `docs/4.7-git-rules-checklist.md` 에 정리했습니다.
