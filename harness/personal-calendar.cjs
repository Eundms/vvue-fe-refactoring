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
      for (const id of [7, 20].includes(day) ? [1] : [1, 2]) {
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
        const displayWrites = [];
        let migrationConflict = false;
        const storageKey = "calendar-display:" + data.viewer + ":" + data.link;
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
          if (path.endsWith("/cycle/display") && route.request().method() === "PUT") {
            const body = route.request().postDataJSON();
            assert.deepEqual(Object.keys(body).sort(), ["display", "link", "owner", "revision"]);
            assert.equal(body.owner, data.viewer);
            assert.equal(body.link, data.link);
            assert.equal(body.revision, data.mine.revision);
            if (migrationConflict) {
              migrationConflict = false;
              data.mine = { ...data.mine, revision: body.revision + 1,
                display: { ...body.display, enabled: false } };
              return route.fulfill({ status: 409, json: {} });
            }
            displayWrites.push(body.display);
            data.mine = { ...data.mine, display: body.display, revision: body.revision + 1 };
            return route.fulfill({ json: data });
          }
          if (path.endsWith("/cycle") && route.request().method() === "PUT") {
            put = route.request().postDataJSON();
            if (day === 20)
              data = JSON.parse(
                fs.readFileSync(
                  "../cycle-api/build/cycle/saved-" + put.revision + ".json"
                )
              );
            if (put.display) data.mine.display = put.display;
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
        const option = (name, group) =>
          page.getByRole("group", { name: group, exact: true }).getByRole("switch", { name, exact: true });
        const own = (name) => option(name, "내 달력에 표시");
        const share = (name) => option(name, "상대방과 공유");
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
        const sharedFlower = page.getByRole("button", { name: "공유받은 날짜 열기" });
        const sharedPanel = page.getByRole("dialog", { name: "공유받은 날짜" });
        assert.equal(await sharedFlower.count(), id === 2 && day !== 21 ? 1 : 0);
        const marks = page.locator("main .personal-dates");
        assert.equal(await marks.count(), 0);
        if (day === 31 && id === 2) {
          await sharedFlower.tap();
          await sharedPanel.waitFor();
          assert.deepEqual(await sharedPanel.locator("dt").allTextContents(), ["예상 가임기", "예상 배란 범위"]);
          await sw("공유받은 날짜 표시").tap();
          await click("닫기");
          await marks.waitFor();
          assert.equal(await marks.locator('[class*="_ovulationRange"]').count(), 5);
          assert.equal(await marks.locator('[class*="_recorded"]').count(), 0);
          assert.equal(await marks.locator('[class*="_startRange"]').count(), 0);
          await sharedFlower.tap();
          await shot("partner-range");
          await page.close();
          continue;
        }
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
            const checkFlower = async (fill) => {
              assert.deepEqual(
                await flower.locator("path").evaluateAll((paths) =>
                  paths.map((path) => path.getAttribute("fill"))
                ),
                Array(5).fill(fill)
              );
            };
            await checkFlower("none");
            const gray = await shot("flower-gray");
            await marks.locator('[class*="_recorded"] abbr').first().tap();
            const blue = await shot("flower-blue");
            await checkFlower("#8ABBFF");
            await dates.first().tap();
            await pause();
            assert.equal(await tags.count(), 0);
            await checkFlower("#FFA7C3");
            await reference.tap();
            await pause();
            assert.equal(await tags.count(), 0);
            const pink = await shot("own-calendar");
            await checkFlower("#FFA7C3");
            await sharp({
              create: { width: 1194, height: 844, channels: 3, background: "#e4ebf5" },
            })
              .composite([gray, blue, pink].map((input, i) => ({ input, left: i * 402, top: 0 })))
              .png()
              .toFile(out + "flower-comparison.png");
            await page.reload();
            await marks.waitFor();
            assert.equal(await dates.count(), 5);
            assert.equal(await tags.count(), 0);
            await flower.tap();
            await click("설정");
            await own("예상 가임기").tap();
            await own("예상 배란일").tap();
            assert.equal(await share("예상 가임기").getAttribute("aria-checked"), "true");
            assert.equal(await share("예상 배란일").getAttribute("aria-checked"), "true");
            await shot("display-options");
            await page.setViewportSize({ width: 320, height: 568 });
            const save = page.getByRole("button", { name: "저장하기" });
            const box = await save.boundingBox();
            assert(box.y >= 0 && box.y + box.height <= 568);
            await share("예상 배란일").scrollIntoViewIfNeeded();
            assert.equal((await save.boundingBox()).y, box.y);
            await page.setViewportSize({ width: 390, height: 844 });
            await click("저장하기");
            await panel.waitFor({ state: "detached" });
            assert.equal(put, undefined);
            assert.deepEqual(displayWrites.at(-1), {
              enabled: true, actual: true, periods: true, fertile: false, ovulation: false,
            });
            assert.equal(await page.evaluate((key) => localStorage.getItem(key), storageKey), null);
            // Simulate another device with a stale local preference.
            await page.evaluate((key) => localStorage.setItem(key, "personal"), storageKey);
            const count = displayWrites.length;
            await page.reload();
            await marks.waitFor();
            assert.equal(await dates.count(), 0);
            assert.equal(await reference.count(), 0);
            assert.equal(await marks.locator('[class*="_recorded"]').count(), 5);
            assert.equal(displayWrites.length, count);
            assert.equal(await page.evaluate((key) => localStorage.getItem(key), storageKey), null);
            await checkFlower("none");
            await flower.tap();
            assert.equal(await panel.locator('[class*="_reference"]').count(), 1);
            await click("설정");
            await own("생리 기간").tap();
            await own("생리 예정일").tap();
            await click("저장하기");
            await page.getByRole("alert").filter({ hasText: "내 달력에 표시할 항목" }).waitFor();
            await own("예상 배란일").tap();
            await click("저장하기");
            await panel.waitFor({ state: "detached" });
            assert.equal(await dates.count(), 0);
            assert.equal(await reference.count(), 1);
            assert.equal(await marks.locator('[class*="_recorded"]').count(), 0);
            await checkFlower("#FFA7C3");
            await flower.tap();
            await click("설정");
            await own("예상 가임기").tap();
            await own("예상 배란일").tap();
            await click("저장하기");
            await panel.waitFor({ state: "detached" });
            assert.equal(await dates.count(), 6);
            assert.equal(await reference.count(), 0);
            await flower.tap();
            await click("설정");
            await sw("내 달력에 표시").tap();
            await click("저장하기");
            await panel.waitFor({ state: "detached" });
            assert.equal(await marks.count(), 0);
            await checkFlower("none");
            await flower.tap();
            await click("설정");
            await sw("내 달력에 표시").tap();
            assert.equal(await own("예상 가임기").getAttribute("aria-checked"), "true");
            assert.equal(await own("예상 배란일").getAttribute("aria-checked"), "false");
            await click("취소");
            assert.equal(put, undefined);
            assert.equal(displayWrites.at(-1).enabled, false);
            data.mine.display = null;
            await page.evaluate((key) => localStorage.setItem(key, "personal:actual,periods"), storageKey);
            await page.reload();
            await marks.waitFor();
            assert.deepEqual(displayWrites.at(-1), {
              enabled: true, actual: true, periods: true, fertile: false, ovulation: false,
            });
            assert.equal(await page.evaluate((key) => localStorage.getItem(key), storageKey), null);
            assert.equal(await dates.count(), 0);
            data.mine.display = null;
            migrationConflict = true;
            const writes = displayWrites.length;
            await page.evaluate((key) => localStorage.setItem(key, "personal"), storageKey);
            const conflict = page.waitForResponse((r) => r.url().endsWith("/cycle/display") && r.status() === 409);
            await page.reload();
            await conflict;
            await flower.waitFor();
            assert.equal(await marks.count(), 0);
            assert.equal(displayWrites.length, writes);
            assert.equal(await page.evaluate((key) => localStorage.getItem(key), storageKey), null);
          } else {
            assert.equal(await summary.nth(1).textContent(), "2월 21일 – 25일");
            assert.equal(await summary.nth(2).textContent(), "1월 22일 – 2월 11일");
            assert.equal(await summary.last().textContent(), "1월 27일 – 2월 11일");
            await panel.getByText("2월 12일 – 21일").waitFor();
            assert.equal(await panel.locator('[class*="_ovulationRange"]').count(), 5);
            await shot("variable");
            await panel.locator(".react-calendar__navigation__next-button").tap();
            await pause();
            assert.equal(await panel.locator('[class*="_ovulationRange"]').count(), 11);
            assert.equal(await panel.locator('[class*="_startRange"]').count(), 9);
            assert.equal(await panel.locator('[class*="_planned"]').count(), 5);
            await shot("next-range");
            await click("설정");
            assert.equal(
              await page
                .getByLabel("생리 주기", { exact: true })
                .inputValue(),
              "34"
            );
            assert.equal(
              await page
                .getByLabel("생리 기간", { exact: true })
                .inputValue(),
              "5"
            );
            await shot("automatic");
            await click("생리 주기 하루 늘리기");
            await click("생리 주기 하루 늘리기");
            await shot("adjusted");
            assert.equal(
              await page
                .getByLabel("생리 주기", { exact: true })
                .inputValue(),
              "36"
            );
            await click("생리 주기 자동 계산으로 변경");
            assert.equal(
              await page
                .getByLabel("생리 주기", { exact: true })
                .inputValue(),
              "34"
            );
            await page.getByLabel("생리 기간", { exact: true }).fill("4");
            await click("생리 기간 자동 계산으로 변경");
            await click("생리 주기 하루 줄이기");
            await click("생리 주기 하루 줄이기");
            assert.equal(
              await page
                .getByLabel("생리 주기", { exact: true })
                .inputValue(),
              "32"
            );
            await click("저장하기");
            await panel.waitFor({ state: "detached" });
            assert.deepEqual(put.automatic, {
              interval: false,
              duration: true,
            });
            assert.equal(put.interval, 32);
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
            await click("기록하기");
            assert.equal(await page.getByLabel("시작일", { exact: true }).inputValue(), "2027-01-21");
            await page.getByLabel("기록 선택").selectOption("2027-01-08");
            const duration = page.getByLabel("실제 기간", { exact: true });
            const end = page.getByLabel("종료일", { exact: true });
            assert.equal(await duration.inputValue(), "4");
            await duration.fill("5");
            assert.equal(await end.inputValue(), "2027-01-12");
            await shot("edit");
            await end.fill("2027-01-11");
            assert.equal(await duration.inputValue(), "4");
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
            await own("예상 배란일").tap();
            await shot("display-only");
            await sw("상대방과 공유").tap();
            await share("생리 예정일").tap();
            await shot("periods-only");
            await click("저장하기");
            await panel.waitFor({ state: "detached" });
            assert.deepEqual(put.records, [{ start: "2027-01-20", end: null }]);
            assert.deepEqual(put.display, {
              enabled: true, actual: true, periods: true, fertile: true, ovulation: false,
            });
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
          assert.equal(await sharedFlower.locator("path").first().getAttribute("fill"), "none");
          if (day === 22) {
            await sharedFlower.tap();
            await sharedPanel.waitFor();
            assert.deepEqual(await sharedPanel.locator("dt").allTextContents(), ["예상 가임기", "예상 배란일"]);
            assert.equal(await sharedPanel.locator("input, select").count(), 0);
            await sw("공유받은 날짜 표시").tap();
            await click("닫기");
          } else {
            await page.goto(base + "/settings");
            await sw("공유받은 날짜 표시").tap();
          }
          assert.equal(put, undefined);
          await page.goto(base + "/calendar?date=" + date);
          await marks.waitFor();
          if (day === 22) {
            const tags = page.locator('main [class*="_tags"] span');
            assert.equal(await tags.count(), 0);
            await page.locator("main .react-calendar__tile--active").tap();
            await pause();
            assert.equal(await tags.count(), 0);
            assert.equal(await marks.locator('[class*="_reference"]').count(), 1);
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
            assert.equal(await sharedFlower.locator("path").first().getAttribute("fill"), "#FFA7C3");
            shots.push(await shot("partner21"));
            await sharedFlower.tap();
            await shot("shared-dates");
            await click("닫기");
            await page
              .locator("main .react-calendar__month-view__days__day")
              .nth(18)
              .tap();
            await pause();
            assert.equal(await tags.count(), 0);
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
            await sharedFlower.tap();
            await sharedPanel.waitFor();
            data = { viewer: 2, link: 3, today: data.today };
            await page.evaluate(() => window.dispatchEvent(new Event("storage")));
            await sharedPanel.waitFor({ state: "detached" });
            assert.equal(await sharedFlower.count(), 0);
            await pause();
            assert.equal(await marks.count(), 0);
            assert.equal(await tags.count(), 0);
            await page.close();
            continue;
          }
          assert.equal(
            await page.locator('main [class*="_reference"]').count(),
            0
          );
          assert.equal(await flower.count(), 0);
          assert.equal(await sharedFlower.locator("path").first().getAttribute("fill"), "#8ABBFF");
          await sharedFlower.tap();
          assert.deepEqual(await sharedPanel.locator("dt").allTextContents(), ["생리 예정일"]);
          await click("닫기");
          assert.equal(put, undefined);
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
