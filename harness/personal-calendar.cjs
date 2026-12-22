// Run CycleControllerTest in the sibling cycle-api checkout, then start Next on port 3476.
const { chromium } = require("playwright");
const sharp = require("sharp");
const fs = require("fs");
const assert = require("node:assert/strict");
const out = "../../outputs/calendar-evidence/";
async function run() {
  fs.mkdirSync(out, { recursive: true });
  const browser = await chromium.launch();
  try {
    for (const day of [7, 31, 22, 21, 25, 26, 20]) {
      const date =
        day === 7
          ? "2026-12-22"
          : day === 31
          ? "2027-01-22"
          : day === 26
          ? "2027-02-20"
          : "2027-01-" + (day === 25 ? 24 : day === 22 ? 21 : day);
      const shots = [];
      for (const id of [7, 31, 20].includes(day) ? [1] : [1, 2]) {
        const page = await browser.newPage({
          viewport: { width: 390, height: 844 },
          isMobile: true,
          hasTouch: true,
          locale: "ko-KR",
          serviceWorkers: "block",
        });
        page.setDefaultTimeout(12000);
        page.on("console", (msg) => {
          if (msg.type() === "error") console.log(msg.text().slice(0, 500));
        });
        page.on("pageerror", (e) => console.log(e.message));
        await page.addInitScript(
          (key) => localStorage.setItem("accessToken", key),
          "fake-" + id
        );
        let data = JSON.parse(
          fs.readFileSync(
            day === 7
              ? "../cycle-api/build/cycle/december.json"
              : "../cycle-api/build/cycle/" + id + "-" + day + ".json"
          )
        );
        const schedules = (
          day !== 26
            ? ["우리 500일", "가족 점심", "저녁 운동"]
            : ["영화 데이트"]
        ).map((scheduleName, i) => ({
          scheduleResDto: {
            scheduleName,
            id: i + 1,
            curDate: date,
            scheduleDate: date,
            repeatCycle: "NONREPEAT",
            dateType: i === 0 && day !== 26 ? "ANNIVERSARY" : "NORMAL",
            ownerSlot: i === 2 ? 1 : 0,
            ownerNickname: i === 2 ? "하늘" : null,
            startTime: day === 26 ? "15:30" : [null, "12:00", "19:00"][i],
            endTime: day === 26 ? "17:30" : [null, "13:00", "20:00"][i],
          },
        }));
        let put;
        await page.route("**/*", (route) => {
          const url = new URL(route.request().url());
          if (url.hostname !== "127.0.0.1")
            return route.fulfill({ status: 200, body: "" });
          const path = url.pathname;
          if (path === "/api/auth/session")
            return route.fulfill({
              json: {
                user: { name: id === 1 ? "하늘" : "바다" },
                expires: "2030-01-01",
              },
            });
          if (path.endsWith("/notify/stream"))
            return route.fulfill({
              contentType: "text/event-stream",
              body: "retry: 60000\n\n",
            });
          if (!path.startsWith("/back/")) return route.continue();
          if (path.endsWith("/cycle") && route.request().method() === "PUT") {
            put = route.request().postDataJSON();
            if (day === 20)
              data = JSON.parse(
                fs.readFileSync(
                  "../cycle-api/build/cycle/saved-" + put.revision + ".json"
                )
              );
          }
          const json = path.endsWith("/notify/settings")
            ? { reminderDays: [], activityMask: 0 }
            : path.endsWith("/stage")
            ? { stage: "complete" }
            : path.endsWith("/calendar-daily")
            ? { schedules }
            : path.endsWith("/calendar")
            ? {
                scheduleMarkers: {
                  [date]:
                    day !== 26 ? ["SPECIAL", "SHARED", "FIRST"] : ["SHARED"],
                  "2027-01-03": ["SPECIAL"],
                  "2027-01-07": ["SPECIAL"],
                  "2027-01-16": ["SPECIAL"],
                  "2027-01-09": ["SPECIAL"],
                  "2027-01-30": ["SPECIAL"],
                },
              }
            : path.endsWith("/cycle")
            ? data
            : {};
          return route.fulfill({ json });
        });
        const base = "http://127.0.0.1:3476";
        const initial = page.waitForResponse((r) => r.url().endsWith("/cycle"));
        await page.goto("http://127.0.0.1:3476/calendar?date=" + date);
        const click = (name) =>
          page.getByRole("button", { name, exact: true }).tap();
        await page
          .getByText(schedules[0].scheduleResDto.scheduleName, { exact: true })
          .first()
          .waitFor();
        await initial;
        const flower = page.getByRole("button", { name: "개인 기록 열기" });
        const sw = (name) => page.getByRole("switch", { name, exact: true });
        const pause = () => page.waitForTimeout(300);
        const shot = async (name) => {
          await pause();
          const buffer = await page.screenshot({
            style: "nextjs-portal{display:none}",
          });
          if (name) fs.writeFileSync(out + name + ".png", buffer);
          return buffer;
        };
        await pause();
        assert.equal(await flower.count(), id === 1 ? 1 : 0);
        const marks = page.locator("main .personal-dates");
        assert.equal(await marks.count(), 0);
        if (day === 7 || day === 31) {
          await flower.tap();
          const panel = page.getByRole("dialog", { name: "개인 기록" });
          const summary = panel.locator('[class*="_summary"] b');
          await summary.first().waitFor();
          if (day === 7) {
            assert.deepEqual(await summary.allTextContents(), [
              "12월 7일 – 11일",
              "1월 4일 – 8일",
              "12월 15일 – 20일",
              "12월 20일 (일)",
            ]);
            assert.deepEqual(
              await panel.locator('[class*="_window"] abbr').allTextContents(),
              ["15", "16", "17", "18", "19"]
            );
            assert.equal(
              await panel.locator('[class*="_reference"] abbr').textContent(),
              "20"
            );
            await shot("december");
            await panel
              .locator(".react-calendar__navigation__next-button")
              .tap();
            await pause();
            assert.match(await summary.last().textContent(), /1월 17일/);
            await panel
              .locator(".react-calendar__navigation__prev-button")
              .tap();
            await pause();
            assert.match(await summary.last().textContent(), /12월 20일/);
            await click("설정");
            await sw("내 달력에 표시").tap();
            await click("저장하기");
            await panel.waitFor({ state: "detached" });
            await marks.waitFor();
            const dates = marks.locator('[class*="_window"] abbr');
            const reference = marks.locator('[class*="_reference"] abbr');
            assert.deepEqual(await dates.allTextContents(), ["15", "16", "17", "18", "19"]);
            assert.deepEqual(await reference.allTextContents(), ["20"]);
            const tags = page.locator('main [class*="_tags"] span');
            assert.equal(await tags.count(), 0);
            await dates.first().tap();
            await tags.first().waitFor();
            assert.deepEqual(await tags.allTextContents(), ["예상 가임기"]);
            await reference.tap();
            await tags.nth(1).waitFor();
            assert.deepEqual(await tags.allTextContents(), ["예상 가임기", "예상 배란일"]);
            await shot("own-calendar");
            await page.reload();
            await marks.waitFor();
            assert.equal(await dates.count(), 5);
            assert.equal(await tags.count(), 0);
            await flower.tap();
            await click("설정");
            await sw("내 달력에 표시").tap();
            await click("저장하기");
            await panel.waitFor({ state: "detached" });
            assert.equal(await marks.count(), 0);
          } else {
            assert.equal(await summary.last().textContent(), "—");
            await panel.getByText(/예측하기 어려워요/).waitFor();
            assert.equal(await summary.nth(1).textContent(), "2월 12일 – 21일");
            await shot("variable");
            await click("설정");
            assert.equal(
              await page
                .getByLabel("평균 생리 주기", { exact: true })
                .inputValue(),
              "30"
            );
            assert.equal(
              await page
                .getByLabel("평균 생리 기간", { exact: true })
                .inputValue(),
              "6"
            );
            await shot("automatic");
            await click("평균 생리 주기 하루 늘리기");
            await click("평균 생리 주기 하루 늘리기");
            await shot("adjusted");
            assert.equal(
              await page
                .getByLabel("평균 생리 주기", { exact: true })
                .inputValue(),
              "32"
            );
            await click("평균 생리 주기 자동으로 복원");
            assert.equal(
              await page
                .getByLabel("평균 생리 주기", { exact: true })
                .inputValue(),
              "30"
            );
            await page.getByLabel("평균 생리 기간", { exact: true }).fill("4");
            await click("평균 생리 기간 자동으로 복원");
            await click("평균 생리 주기 하루 줄이기");
            await click("평균 생리 주기 하루 줄이기");
            assert.equal(
              await page
                .getByLabel("평균 생리 주기", { exact: true })
                .inputValue(),
              "28"
            );
            await click("저장하기");
            await panel.waitFor({ state: "detached" });
            assert.deepEqual(put.automatic, {
              interval: false,
              duration: true,
            });
            assert.equal(put.interval, 28);
          }
          await page.close();
          continue;
        }
        if (day === 22 && id === 1) {
          shots.push(await shot("home"));
          await flower.tap();
          await click("설정");
          for (const label of [
            "생리 기간",
            "생리 예정일",
            "예상 가임기",
            "예상 배란일",
          ])
            assert.equal(
              await sw(label).getAttribute("aria-checked"),
              label === "생리 기간" ? "false" : "true"
            );
          await shot("settings");
          await sw("예상 배란일").tap();
          await click("저장하기");
          await pause();
          assert.deepEqual(put.share, {
            actual: false,
            periods: true,
            fertile: true,
            ovulation: false,
          });
          await flower.tap();
          await click("설정");
          await sw("생리 기간").tap();
          data.mine = {
            ...data.mine,
            revision: data.mine.revision + 1,
            share: null,
          };
          const refresh = page.waitForResponse((r) =>
            r.url().endsWith("/cycle")
          );
          await page.evaluate(() => window.dispatchEvent(new Event("storage")));
          await refresh;
          await page
            .getByRole("dialog", { name: "개인 기록" })
            .waitFor({ state: "detached" });
          await flower.tap();
          await click("설정");
          assert.equal(
            await sw("상대방과 공유").getAttribute("aria-checked"),
            "false"
          );
          await page.close();
          continue;
        }
        if (id === 1) {
          await flower.tap();
          const panel = page.getByRole("dialog", { name: "개인 기록" });
          await panel.waitFor();
          if (day === 21) {
            await shot("detail");
            await click("예상일 안내");
            await shot("info");
            await click("예상일 안내");
            assert.equal(await panel.locator('[class*="_window"]').count(), 5);
            assert.equal(
              await panel.locator('[class*="_reference"]').count(),
              1
            );
            await click("날짜 수정");
            await shot("edit");
            await page.getByLabel("종료일", { exact: true }).fill("2027-01-11");
          } else if (day === 20) {
            await click("기록하기");
            assert.equal(
              await page.getByLabel("시작일", { exact: true }).inputValue(),
              "2027-01-20"
            );
          } else {
            await click("날짜 수정");
          }
          assert.equal(await sw("내 달력에 표시").count(), 0);
          await click("저장하기");
          await panel.waitFor({ state: "detached" });
          assert.equal(put.owner, 1);
          if (day === 20) {
            assert.deepEqual(put.records, [{ start: "2027-01-20", end: null }]);
            assert.equal(put.share, null);
            await flower.tap();
            await click("설정");
            await sw("내 달력에 표시").tap();
            await sw("상대방과 공유").tap();
            await sw("생리 예정일").tap();
            await shot("periods-only");
            await click("저장하기");
            await panel.waitFor({ state: "detached" });
            assert.deepEqual(put.records, [{ start: "2027-01-20", end: null }]);
            assert.deepEqual(put.share, {
              actual: false,
              periods: true,
              fertile: false,
              ovulation: false,
            });
            await page.close();
            continue;
          }
          if (day === 21) assert.equal(put.records[0].end, "2027-01-11");
          await flower.tap();
          await click("설정");
          await sw("내 달력에 표시").tap();
          await click("저장하기");
          await panel.waitFor({ state: "detached" });
          await marks.waitFor();
          if (day === 21) {
            assert.equal(await marks.locator('[class*="_reference"]').count(), 1);
            assert.equal(await marks.locator('[class*="_window"]').count(), 5);
          }
          if (day !== 26)
            assert.equal(
              await page
                .locator("main .react-calendar__tile--active .absoluteDiv span")
                .count(),
              3
            );
        } else if (day !== 21) {
          await page.goto(base + "/settings");
          await sw("공유받은 날짜 표시").tap();
          await page.goto(base + "/calendar?date=" + date);
          await marks.waitFor();
          if (day === 22) {
            const tags = page.locator('main [class*="_tags"] span');
            assert.equal(await tags.count(), 0);
            await page.locator("main .react-calendar__tile--active").tap();
            await tags.first().waitFor();
            assert.deepEqual(await tags.allTextContents(), [
              "예상 가임기",
              "예상 배란일",
            ]);
            assert.equal(
              await page.locator('main [class*="_recorded"]').count(),
              0
            );
            assert.equal(
              await page
                .locator("main .react-calendar__tile--active .absoluteDiv span")
                .count(),
              3
            );
            assert.equal(await flower.count(), 0);
            assert.equal(
              await page
                .locator("main .react-calendar__tile--active")
                .evaluate((e) => getComputedStyle(e).backgroundColor),
              "rgba(0, 0, 0, 0)"
            );
            shots.push(await shot("partner21"));
            await page
              .locator("main .react-calendar__month-view__days__day")
              .nth(18)
              .tap();
            await pause();
            assert.deepEqual(await tags.allTextContents(), ["예상 가임기"]);
            await shot("partner19");
            for (const width of [320, 500]) {
              await page.setViewportSize({
                width,
                height: width === 320 ? 568 : 844,
              });
              assert.equal(
                await page.evaluate(() => document.documentElement.scrollWidth),
                width
              );
            }
            data = { viewer: 2, link: 3, today: data.today };
            await page.reload();
            await pause();
            assert.equal(await marks.count(), 0);
            assert.equal(await tags.count(), 0);
            await page.close();
            continue;
          }
          if (day === 21) {
            assert.equal(await marks.locator('[class*="_reference"]').count(), 1);
            assert.equal(await marks.locator('[class*="_window"]').count(), 5);
          }
          assert.equal(await flower.count(), 0);
          assert.equal(
            await page.locator('main [class*="_planned"]').count(),
            5
          );
          assert.equal(
            await page.locator('main [class*="_recorded"]').count(),
            0
          );
        }
        shots.push(await shot());
        await page.close();
      }
      if (shots.length === 2)
        await sharp({
          create: {
            width: 796,
            height: 844,
            channels: 3,
            background: "#e4ebf5",
          },
        })
          .composite(
            shots.map((input, i) => ({ input, left: i * 406, top: 0 }))
          )
          .png()
          .toFile(out + "accounts-" + day + ".png");
      console.log("passed day", day);
    }
    await sharp({
      create: { width: 1202, height: 844, channels: 3, background: "#e4ebf5" },
    })
      .composite(
        ["detail", "edit", "settings"].map((name, i) => ({
          input: out + name + ".png",
          left: i * 406,
          top: 0,
        }))
      )
      .png()
      .toFile(out + "screens.png");
  } finally {
    await browser.close();
  }
}
run().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
