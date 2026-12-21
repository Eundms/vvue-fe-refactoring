// Run CycleControllerTest in the sibling cycle-api checkout, then start Next on port 3476.
const { chromium } = require("playwright");
const sharp = require("sharp");
const fs = require("fs");
const assert = require("node:assert/strict");
const out = "../../outputs/vvue-cycle/";
async function run() {
  const browser = await chromium.launch();
  try {
    for (const day of [25, 26]) {
      const date = day === 25 ? "2027-01-24" : "2027-02-20";
      const shots = [];
      for (const id of [1, 2]) {
        const page = await browser.newPage({
          viewport: { width: 390, height: 844 },
          isMobile: true,
          hasTouch: true,
          locale: "ko-KR",
          serviceWorkers: "block",
        });
        page.setDefaultTimeout(45000);
        page.on("console", (msg) => {
          if (msg.type() === "error") console.log(msg.text().slice(0, 500));
        });
        page.on("pageerror", (e) => console.log(e.message));
        await page.addInitScript(
          (key) => localStorage.setItem("accessToken", key),
          "fake-" + id
        );
        const data = JSON.parse(
          fs.readFileSync(
            "../cycle-api/build/cycle/" + id + "-" + day + ".json"
          )
        );
        const schedules = (
          day === 25
            ? ["우리 500일", "가족 점심", "저녁 운동"]
            : ["영화 데이트"]
        ).map((scheduleName, i) => ({
          scheduleResDto: {
            scheduleName,
            id: i + 1,
            curDate: date,
            scheduleDate: date,
            repeatCycle: "NONREPEAT",
            dateType: i === 0 && day === 25 ? "ANNIVERSARY" : "NORMAL",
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
          if (path.endsWith("/cycle") && route.request().method() === "PUT")
            put = route.request().postDataJSON();
          const json = path.endsWith("/stage")
            ? { stage: "complete" }
            : path.endsWith("/calendar-daily")
            ? { schedules }
            : path.endsWith("/calendar")
            ? {
                ownerSlots: {
                  [date]: day === 25 ? [0, 1] : [0],
                  "2027-01-03": [0],
                  "2027-01-07": [0],
                  "2027-01-16": [0],
                  "2027-01-21": [0],
                  "2027-01-30": [0],
                },
              }
            : path.endsWith("/cycle")
            ? data
            : {};
          return route.fulfill({ json });
        });
        await page.goto("http://127.0.0.1:3476/calendar?date=" + date);
        const click = (name) =>
          page.getByRole("button", { name, exact: true }).tap();
        await page
          .getByText(schedules[0].scheduleResDto.scheduleName, { exact: true })
          .first()
          .waitFor();
        assert.equal(
          await page
            .locator('.react-calendar [aria-label="생리 예정 기간"]')
            .count(),
          0
        );
        await click("주기 표시");
        await page.getByLabel("실제 시작일").waitFor();
        await click(id === 1 ? "내 주기" : "공유된 주기");
        await page
          .locator(
            '.react-calendar [aria-label="실제 기록"],.react-calendar [aria-label="생리 예정 기간"]'
          )
          .first()
          .waitFor();
        await page.waitForTimeout(350);
        console.log(
          id,
          day,
          (await page.locator("main").innerText()).slice(-135)
        );
        if (day === 25) {
          assert(
            (await page.locator("main").innerText()).includes(
              id === 1 ? "02.20 ~ 02.24" : "02.18 ~ 02.22"
            )
          );
          assert.equal(
            await page
              .locator(".react-calendar__tile--active .absoluteDiv span")
              .count(),
            2
          );
        } else
          assert.equal(
            await page
              .locator('.react-calendar [aria-label="생리 예정 기간"]')
              .count(),
            5
          );
        assert.equal(
          await page
            .locator('.react-calendar [aria-label="예상 배란일"]')
            .count(),
          id === 1 && day === 26 ? 1 : 0
        );
        if (id === 2)
          assert.equal(
            await page
              .locator('.react-calendar [aria-label="실제 기록"]')
              .count(),
            0
          );
        shots.push(
          await page.screenshot({ style: "nextjs-portal {display:none}" })
        );
        if (id === 1 && day === 25) {
          await click("내 주기");
          await page.screenshot({ path: out + "local-edit.png" });
          await page.getByLabel("종료일", { exact: false }).fill("2027-01-25");
          await click("저장하고 내 주기 보기");
          await page.locator("dialog").waitFor({ state: "detached" });
          assert.equal(put.records[1].end, "2027-01-25");
          assert.equal(put.share.actual, false);
          assert.equal(put.owner, 1);
          await click("내 주기");
          await click("끄기");
          assert.equal(
            await page
              .locator('.react-calendar [aria-label="실제 기록"]')
              .count(),
            0
          );
        }
        await page.close();
      }
      await sharp({
        create: { width: 796, height: 844, channels: 3, background: "#e4ebf5" },
      })
        .composite(shots.map((input, i) => ({ input, left: i * 406, top: 0 })))
        .png()
        .toFile(out + "local-" + day + ".png");
    }
  } finally {
    await browser.close();
  }
}
run().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
