const STORAGE_KEY = "ai-training-portal-progress-v1";

const app = document.getElementById("app");
const homeButton = document.getElementById("homeButton");

let currentView = { type: "home", chapterId: null };
let progress = loadProgress();

homeButton.addEventListener("click", () => {
  navigateHome();
});

render();

function createEmptyChapterProgress(chapter) {
  return {
    videoOpened: false,
    quizAnswers: chapter.quizzes.map(() => null),
    handsOnChecks: chapter.handsOns.map(() => false),
    completed: false
  };
}

function normalizeChapterProgress(chapter, savedChapter = {}) {
  const fallback = createEmptyChapterProgress(chapter);
  const quizAnswers = chapter.quizzes.map((_, index) => {
    const value = savedChapter.quizAnswers?.[index];
    return value === true || value === false ? value : null;
  });
  const handsOnChecks = chapter.handsOns.map((_, index) => Boolean(savedChapter.handsOnChecks?.[index]));

  return {
    videoOpened: Boolean(savedChapter.videoOpened),
    quizAnswers,
    handsOnChecks,
    completed: Boolean(savedChapter.completed)
  };
}

function loadProgress() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    return COURSE_DATA.reduce((acc, chapter) => {
      acc[chapter.id] = normalizeChapterProgress(chapter, parsed[chapter.id]);
      return acc;
    }, {});
  } catch (error) {
    return COURSE_DATA.reduce((acc, chapter) => {
      acc[chapter.id] = createEmptyChapterProgress(chapter);
      return acc;
    }, {});
  }
}

function saveProgress() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
}

function updateChapterProgress(chapterId, updater) {
  const chapter = getChapter(chapterId);
  const nextValue = normalizeChapterProgress(chapter, updater({ ...progress[chapterId] }));
  progress = {
    ...progress,
    [chapterId]: nextValue
  };
  saveProgress();
}

function getChapter(chapterId) {
  return COURSE_DATA.find((chapter) => chapter.id === Number(chapterId));
}

function getChapterStatus(chapterId) {
  const chapterProgress = progress[chapterId];
  if (chapterProgress.completed) {
    return { label: "完了", className: "is-complete" };
  }

  const hasStarted =
    chapterProgress.videoOpened ||
    chapterProgress.quizAnswers.some((answer) => answer !== null) ||
    chapterProgress.handsOnChecks.some(Boolean);

  if (hasStarted) {
    return { label: "進行中", className: "is-in-progress" };
  }

  return { label: "未着手", className: "is-not-started" };
}

function getCorrectCount(chapterId) {
  return progress[chapterId].quizAnswers.filter((answer) => answer === true).length;
}

function getAnsweredCount(chapterId) {
  return progress[chapterId].quizAnswers.filter((answer) => answer !== null).length;
}

function getCompletedCount() {
  return COURSE_DATA.filter((chapter) => progress[chapter.id].completed).length;
}

function escapeHtml(text) {
  return String(text)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function render() {
  homeButton.hidden = currentView.type === "home";
  app.innerHTML = currentView.type === "home"
    ? renderHome()
    : renderChapter(currentView.chapterId);

  bindViewEvents();
}

function renderHome() {
  const totalCorrect = COURSE_DATA.reduce((sum, chapter) => sum + getCorrectCount(chapter.id), 0);

  return `
    <section class="hero-card">
      <div class="hero-grid">
        <div>
          <h2>動画・確認問題・Copilotハンズオンで、段階的に学びを深めましょう</h2>
          <p>このサイトでは、各章ごとに「動画を見る → ○×問題で理解を確認する → Copilotで実践する」という流れで進められます。進捗は自動で保存されるので、途中から再開できます。</p>
          <div class="hero-actions">
            <button class="start-button" type="button" data-action="open-chapter" data-chapter-id="1">第1章から始める</button>
            <button class="secondary-button" type="button" data-action="scroll-to-courses">章一覧を見る</button>
          </div>
        </div>
        <div class="summary-card">
          <h3>学習の進み具合</h3>
          <div class="stats-grid">
            <div>
              <p class="muted-label">完了した章</p>
              <strong>${getCompletedCount()} / ${COURSE_DATA.length}章</strong>
            </div>
            <div>
              <p class="muted-label">確認問題の正答数</p>
              <strong>${totalCorrect} / ${COURSE_DATA.length * 5}問</strong>
            </div>
          </div>
        </div>
      </div>
    </section>

    <section class="section-card">
      <div class="section-heading">
        <div>
          <h2>学習の流れ</h2>
          <p>どの章も、次の7ステップで迷わず進められるようにしています。</p>
        </div>
      </div>
      <ol class="stepper">
        <li><span class="step-number">1</span><div><strong>動画を見る</strong><p>まずはこの章の動画を見ましょう。</p></div></li>
        <li><span class="step-number">2</span><div><strong>確認問題に取り組む</strong><p>動画視聴後に、○×問題で理解を確かめます。</p></div></li>
        <li><span class="step-number">3</span><div><strong>解説を読む</strong><p>正解・不正解に関わらず、詳しい解説と誤答しやすいポイントを確認します。</p></div></li>
        <li><span class="step-number">4</span><div><strong>Copilotハンズオンへ進む</strong><p>プロンプトをコピーして、実際に試してみます。</p></div></li>
        <li><span class="step-number">5</span><div><strong>学びを振り返る</strong><p>確認ポイントを見ながら、何が学べたかを整理します。</p></div></li>
        <li><span class="step-number">6</span><div><strong>章を完了する</strong><p>完了ボタンで進捗を保存し、達成状況を残します。</p></div></li>
        <li><span class="step-number">7</span><div><strong>次の章へ進む</strong><p>無理のないペースで次の章に進みましょう。</p></div></li>
      </ol>
    </section>

    <section class="section-card" id="courseList">
      <div class="section-heading">
        <div>
          <h2>章一覧</h2>
          <p>現在の進捗と正答数を確認しながら、好きな章から再開できます。</p>
        </div>
      </div>
      <div class="course-grid">
        ${COURSE_DATA.map((chapter) => {
          const status = getChapterStatus(chapter.id);
          return `
            <article class="chapter-card">
              <div class="badge-row">
                <span class="status-pill ${status.className}">${status.label}</span>
                <span class="metric">正答数 ${getCorrectCount(chapter.id)} / ${chapter.quizzes.length}</span>
              </div>
              <div>
                <h3>${escapeHtml(chapter.title)}</h3>
                <p>${escapeHtml(chapter.description)}</p>
              </div>
              <div class="button-row">
                <button class="primary-button" type="button" data-action="open-chapter" data-chapter-id="${chapter.id}">この章を開く</button>
              </div>
            </article>
          `;
        }).join("")}
      </div>
    </section>
  `;
}

function renderChapter(chapterId) {
  const chapter = getChapter(chapterId);
  if (!chapter) {
    return `<section class="empty-state"><p>章データが見つかりませんでした。</p></section>`;
  }

  const chapterProgress = progress[chapter.id];
  const answeredCount = getAnsweredCount(chapter.id);
  const correctCount = getCorrectCount(chapter.id);
  const nextChapter = COURSE_DATA.find((item) => item.id === chapter.id + 1);
  const status = getChapterStatus(chapter.id);
  const allAnswered = answeredCount === chapter.quizzes.length;

  return `
    <section class="chapter-header-card hero-card">
      <div class="chapter-top-grid">
        <div>
          <p class="eyebrow">Chapter ${chapter.id}</p>
          <h2>${escapeHtml(chapter.title)}</h2>
          <p>${escapeHtml(chapter.description)}</p>
        </div>
        <div class="summary-card">
          <div class="status-row">
            <span class="status-pill ${status.className}">${status.label}</span>
            <span class="metric">正答数 ${correctCount} / ${chapter.quizzes.length}</span>
          </div>
          <ul class="chapter-meta">
            <li class="small-note">動画 ${chapterProgress.videoOpened ? "確認済み" : "未確認"}</li>
            <li class="small-note">問題 ${answeredCount} / ${chapter.quizzes.length} 回答済み</li>
            <li class="small-note">ハンズオン ${chapterProgress.handsOnChecks.filter(Boolean).length} / ${chapter.handsOns.length} チェック済み</li>
          </ul>
        </div>
      </div>
    </section>

    <div class="section-stack">
      <section class="section-card" id="step-video">
        <div class="section-heading">
          <div>
            <h3>1. 動画視聴</h3>
            <p>まずはこの章の動画を見ましょう。動画の操作はご自身で行ってください。</p>
          </div>
          <a class="step-link" href="${escapeHtml(chapter.videoUrl)}" target="_blank" rel="noopener noreferrer" data-action="open-video" data-chapter-id="${chapter.id}">動画を新しいタブで開く</a>
        </div>
        <ul class="info-list">
          <li>章タイトルと説明を確認してから視聴を始めると、何を意識して見るべきかがつかみやすくなります。</li>
          <li>動画の再生・停止はご自身で行ってください。</li>
        </ul>
      </section>

      <section class="section-card" id="step-quiz">
        <div class="section-heading">
          <div>
            <h3>2. 章末確認問題</h3>
            <p>次に章末確認問題に取り組みましょう。○か×かを選んでください。</p>
          </div>
          <div class="badge-row">
            <span class="metric">回答済み ${answeredCount} / ${chapter.quizzes.length}</span>
            <span class="metric">正答数 ${correctCount} / ${chapter.quizzes.length}</span>
          </div>
        </div>
        <div class="quiz-list">
          ${chapter.quizzes.map((quiz, index) => renderQuizCard(chapter, quiz, index)).join("")}
        </div>
        <div class="summary-card">
          <div class="summary-row">
            <strong>${allAnswered ? `${chapter.quizzes.length}問中${correctCount}問正解` : "5問すべて回答すると結果がまとまって表示されます。"}</strong>
          </div>
          <div class="quiz-actions">
            <button class="secondary-button" type="button" data-action="reset-quiz" data-chapter-id="${chapter.id}">もう一度挑戦する</button>
          </div>
        </div>
      </section>

      <section class="section-card" id="step-handson">
        <div class="section-heading">
          <div>
            <h3>3. Copilotハンズオン</h3>
            <p>Copilotを開いて、以下のプロンプトを試してみましょう。</p>
          </div>
          <a class="step-link" href="https://copilot.microsoft.com/" target="_blank" rel="noopener noreferrer">Copilotを新しいタブで開く</a>
        </div>
        <div class="handson-list">
          ${chapter.handsOns.map((handsOn, index) => renderHandsOnCard(chapter, handsOn, index)).join("")}
        </div>
      </section>

      <section class="section-card" id="step-complete">
        <div class="section-heading">
          <div>
            <h3>4. 完了・ナビゲーション</h3>
            <p>${chapterProgress.completed ? "この章は完了です。必要に応じて復習してから次の章へ進みましょう。" : "学習が一通り終わったら、この章を完了として記録しましょう。"}</p>
          </div>
        </div>
        <div class="nav-actions">
          <button class="primary-button" type="button" data-action="toggle-complete" data-chapter-id="${chapter.id}">
            ${chapterProgress.completed ? "完了を取り消す" : "この章を完了する"}
          </button>
          <button class="secondary-button" type="button" data-action="open-chapter" data-chapter-id="${nextChapter ? nextChapter.id : chapter.id}" ${nextChapter ? "" : "disabled"}>
            ${nextChapter ? "次の章へ進む" : "最終章です"}
          </button>
          <button class="ghost-button" type="button" data-action="go-home">トップへ戻る</button>
        </div>
      </section>
    </div>
  `;
}

function renderQuizCard(chapter, quiz, index) {
  const answerState = progress[chapter.id].quizAnswers[index];
  const answered = answerState !== null;
  const isCorrect = answerState === true;

  return `
    <article class="quiz-card" id="quiz-card-${chapter.id}-${index}">
      <div class="badge-row">
        <span class="badge">問題 ${index + 1}</span>
      </div>
      <h4>${escapeHtml(quiz.question)}</h4>
      <div class="answer-group">
        <button
          class="answer-button ${answered && quiz.answer === true ? "selected-true" : ""}"
          type="button"
          data-action="answer-quiz"
          data-chapter-id="${chapter.id}"
          data-quiz-index="${index}"
          data-answer="true"
          ${answered ? "disabled" : ""}
        >○（正しい）</button>
        <button
          class="answer-button ${answered && quiz.answer === false ? "selected-false" : ""}"
          type="button"
          data-action="answer-quiz"
          data-chapter-id="${chapter.id}"
          data-quiz-index="${index}"
          data-answer="false"
          ${answered ? "disabled" : ""}
        >×（誤り）</button>
      </div>
      ${answered ? `
        <div class="result-panel ${isCorrect ? "correct" : "incorrect"}">
          <p class="result-title">${isCorrect ? "正解！" : `不正解 正しい答えは「${quiz.answer ? "○" : "×"}」です。`}</p>
          <p><strong>詳しい解説:</strong> ${escapeHtml(quiz.explanation)}</p>
          <p><strong>誤答しやすいポイント:</strong> ${escapeHtml(quiz.trap)}</p>
        </div>
      ` : ""}
    </article>
  `;
}

function renderHandsOnCard(chapter, handsOn, index) {
  const checked = progress[chapter.id].handsOnChecks[index];

  return `
    <article class="handson-card">
      <div class="badge-row">
        <span class="badge">${escapeHtml(handsOn.title)}</span>
      </div>
      <p>${escapeHtml(handsOn.description)}</p>
      <div class="prompt-box">${escapeHtml(handsOn.prompt)}</div>
      <ul class="info-list">
        <li><strong>差し替え箇所:</strong> ${escapeHtml(handsOn.replaceParts)}</li>
        <li><strong>確認ポイント:</strong> ${escapeHtml(handsOn.checkPoints)}</li>
      </ul>
      <div class="handson-actions">
        <button class="copy-button" type="button" data-action="copy-prompt" data-chapter-id="${chapter.id}" data-handson-index="${index}">プロンプトをコピー</button>
        <label class="check-toggle">
          <input type="checkbox" data-action="toggle-handson" data-chapter-id="${chapter.id}" data-handson-index="${index}" ${checked ? "checked" : ""}>
          <span>試したらチェック</span>
        </label>
      </div>
      <p class="copy-feedback" id="copy-feedback-${chapter.id}-${index}"></p>
    </article>
  `;
}

function bindViewEvents() {
  app.querySelectorAll("[data-action='open-chapter']").forEach((button) => {
    button.addEventListener("click", () => navigateChapter(Number(button.dataset.chapterId)));
  });

  app.querySelectorAll("[data-action='go-home']").forEach((button) => {
    button.addEventListener("click", () => navigateHome());
  });

  app.querySelectorAll("[data-action='scroll-to-courses']").forEach((button) => {
    button.addEventListener("click", () => {
      document.getElementById("courseList")?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  });

  app.querySelectorAll("[data-action='open-video']").forEach((link) => {
    link.addEventListener("click", () => {
      updateChapterProgress(Number(link.dataset.chapterId), (chapterProgress) => ({
        ...chapterProgress,
        videoOpened: true
      }));
      render();
    });
  });

  app.querySelectorAll("[data-action='answer-quiz']").forEach((button) => {
    button.addEventListener("click", () => {
      const chapterId = Number(button.dataset.chapterId);
      const quizIndex = Number(button.dataset.quizIndex);
      const chapter = getChapter(chapterId);
      const selectedAnswer = button.dataset.answer === "true";
      const isCorrect = chapter.quizzes[quizIndex].answer === selectedAnswer;
      const clickedCard = button.closest(".quiz-card");
      const cardTopBeforeRender = clickedCard ? clickedCard.getBoundingClientRect().top : null;

      updateChapterProgress(chapterId, (chapterProgress) => {
        const nextAnswers = [...chapterProgress.quizAnswers];
        nextAnswers[quizIndex] = isCorrect;
        return {
          ...chapterProgress,
          quizAnswers: nextAnswers
        };
      });

      render();

      if (cardTopBeforeRender !== null) {
        requestAnimationFrame(() => {
          const updatedCard = document.getElementById(`quiz-card-${chapterId}-${quizIndex}`);
          if (!updatedCard) {
            return;
          }

          const cardTopAfterRender = updatedCard.getBoundingClientRect().top;
          window.scrollBy({
            top: cardTopAfterRender - cardTopBeforeRender,
            behavior: "auto"
          });
        });
      }
    });
  });

  app.querySelectorAll("[data-action='reset-quiz']").forEach((button) => {
    button.addEventListener("click", () => {
      const chapterId = Number(button.dataset.chapterId);
      const chapter = getChapter(chapterId);
      updateChapterProgress(chapterId, (chapterProgress) => ({
        ...chapterProgress,
        quizAnswers: chapter.quizzes.map(() => null)
      }));
      render();

      requestAnimationFrame(() => {
        document.getElementById("step-quiz")?.scrollIntoView({
          behavior: "smooth",
          block: "start"
        });
      });
    });
  });

  app.querySelectorAll("[data-action='copy-prompt']").forEach((button) => {
    button.addEventListener("click", async () => {
      const chapterId = Number(button.dataset.chapterId);
      const handsonIndex = Number(button.dataset.handsonIndex);
      const handsOn = getChapter(chapterId).handsOns[handsonIndex];
      const feedback = document.getElementById(`copy-feedback-${chapterId}-${handsonIndex}`);

      try {
        await navigator.clipboard.writeText(handsOn.prompt);
        if (feedback) {
          feedback.textContent = "コピーしました！ Copilotに貼り付けて試してみましょう。";
        }
      } catch (error) {
        if (feedback) {
          feedback.textContent = "コピーに失敗しました。もう一度お試しください。";
        }
      }
    });
  });

  app.querySelectorAll("[data-action='toggle-handson']").forEach((checkbox) => {
    checkbox.addEventListener("change", () => {
      const chapterId = Number(checkbox.dataset.chapterId);
      const handsonIndex = Number(checkbox.dataset.handsonIndex);
      updateChapterProgress(chapterId, (chapterProgress) => {
        const nextChecks = [...chapterProgress.handsOnChecks];
        nextChecks[handsonIndex] = checkbox.checked;
        return {
          ...chapterProgress,
          handsOnChecks: nextChecks
        };
      });
      render();
      document.getElementById("step-handson")?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    });
  });

  app.querySelectorAll("[data-action='toggle-complete']").forEach((button) => {
    button.addEventListener("click", () => {
      const chapterId = Number(button.dataset.chapterId);
      updateChapterProgress(chapterId, (chapterProgress) => ({
        ...chapterProgress,
        completed: !chapterProgress.completed
      }));
      render();
    });
  });
}

function navigateHome() {
  currentView = { type: "home", chapterId: null };
  render();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function navigateChapter(chapterId) {
  currentView = { type: "chapter", chapterId };
  render();
  window.scrollTo({ top: 0, behavior: "smooth" });
}
