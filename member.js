(() => {
  "use strict";

  const config = window.AROMA_MEMBER_CONFIG || {};
  const apiBaseUrl = String(config.apiBaseUrl || "").replace(/\/$/, "");
  const storageKey = "aromaGuardianMemberSession";
  const button = document.querySelector("#memberButton");
  const overlay = document.querySelector("#memberOverlay");
  let token = sessionStorage.getItem(storageKey) || localStorage.getItem(storageKey) || "";
  let loginError = "";

  if (!button || !overlay) return;

  button.addEventListener("click", () => openMember());
  overlay.addEventListener("click", event => {
    if (event.target.matches("[data-member-close]")) closeMember();
  });
  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && !overlay.classList.contains("hidden")) closeMember();
  });

  const fragment = new URLSearchParams(location.hash.replace(/^#/, "").replace(/^member-login&?/, ""));
  const exchangeCode = fragment.get("code");
  loginError = fragment.get("login_error") || "";
  const memberHashRequested = location.hash === "#member" || location.hash === "#memberButton";
  if (exchangeCode || loginError || location.hash.startsWith("#member-login") || memberHashRequested) {
    history.replaceState(null, "", `${location.pathname}${location.search}#member`);
    openMember(exchangeCode);
  }
  window.addEventListener("hashchange", () => {
    if (location.hash === "#member" || location.hash === "#memberButton") openMember();
  });

  async function openMember(code = "") {
    code = typeof code === "string" ? code : "";
    overlay.classList.remove("hidden");
    overlay.setAttribute("aria-hidden", "false");
    renderLoading();

    if (!config.enabled || !apiBaseUrl) {
      renderSetupPending();
      return;
    }

    try {
      if (code) await exchange(code);
      if (!token) {
        renderSignedOut();
        return;
      }
      const me = await api("/api/me");
      renderMember(me);
    } catch (error) {
      if (error.status === 401) {
        clearToken();
        renderSignedOut("登入已失效，請重新登入。");
      } else {
        renderSignedOut(error.message || "目前無法連線，請稍後再試。");
      }
    }
  }

  // Reader content is delivered as a sandboxed, self-contained document.
  // Keep its interactions working without granting forms or same-origin access.
  function prepareReaderHtml(html) {
    const doc = new DOMParser().parseFromString(html, "text/html");
    const width = document.documentElement.clientWidth;
    // Some mobile srcdoc frames retain a wider layout viewport than their host.
    // Base breakpoints on the reader container so the document still fits.
    for (const style of doc.querySelectorAll("style")) {
      style.textContent = style.textContent.replace(
        /@media\s*\(\s*max-width\s*:\s*(\d+)px\s*\)/g,
        "@container member-reader (max-width:$1px)"
      );
    }
    doc.documentElement.style.setProperty("--member-reader-width", `${width}px`);
    doc.documentElement.style.setProperty("--member-reader-height", `${Math.max(240, document.documentElement.clientHeight - 48)}px`);
    const sizing = doc.createElement("style");
    sizing.textContent = `
      body{width:var(--member-reader-width);max-width:100%;padding-bottom:max(0px,calc(100vh - var(--member-reader-height)))}
      main,.top,.footer,.overlay{container:member-reader / inline-size}
      .overlay{right:auto;bottom:auto;top:0;left:0;width:var(--member-reader-width);max-width:100%;height:var(--member-reader-height)}
      .modal,.chat{max-height:calc(var(--member-reader-height) - 32px)}
      .launcher{right:auto;bottom:auto;top:max(8px,calc(var(--member-reader-height) - 70px));left:max(8px,calc(var(--member-reader-width) - 200px));max-width:calc(var(--member-reader-width) - 16px)}
    `;
    doc.head.append(sizing);
    const resize = doc.createElement("script");
    resize.textContent = `
      window.addEventListener("message", event => {
        if (event.source !== parent || event.data?.type !== "aroma-reader-size") return;
        const width = event.data.width;
        if (Number.isFinite(width) && width >= 240 && width <= 10000)
          document.documentElement.style.setProperty("--member-reader-width", width + "px");
        const height = event.data.height;
        if (Number.isFinite(height) && height >= 100 && height <= 10000)
          document.documentElement.style.setProperty("--member-reader-height", height + "px");
      });
    `;
    resize.textContent += "\nwindow.addEventListener('DOMContentLoaded', " + mountSeries.toString() + ");";
    doc.body.append(resize);
    for (const script of doc.querySelectorAll("script:not([src])")) {
      script.textContent = script.textContent.replace(
        'document.querySelector(".ask").onsubmit=e=>{e.preventDefault();answer(document.querySelector("#q").value)}',
        'const ask=document.querySelector(".ask");const send=()=>answer(ask.querySelector("#q").value);ask.onsubmit=e=>{e.preventDefault();send()};const sendButton=ask.querySelector("button");sendButton.type="button";sendButton.onclick=send;ask.querySelector("#q").onkeydown=e=>{if(e.key==="Enter"&&!e.isComposing){e.preventDefault();send()}}'
      ).replace(
        'region:"膝後",x:64,y:65',
        'region:"膝後",x:36,y:65'
      );
    }
    return "<!doctype html>\n" + doc.documentElement.outerHTML;
  }

  function mountSeries() {
    for(const foot of [false,true]){
    const card = document.createElement("div");
    card.style.cssText="box-sizing:border-box;width:100%;margin:16px auto;padding:14px 18px;background:#edf6ed;color:#244c38;border:1px solid #c6ddcd;border-radius:18px;grid-column:1/-1";
    card.innerHTML='<div style="font-size:14px;color:#43664f">經絡芳香照護</div><div style="font-size:21px;font-weight:700;margin:4px 0 10px">頭部經絡與芳香頭療</div><div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap;justify-content:space-between"><strong style="font-size:18px">第一集｜認識頭部經絡走向</strong><button type="button" style="border:0;border-radius:24px;background:#285b43;color:white;padding:10px 20px;cursor:pointer;font-size:16px">▶ 觀看影片 · 15 秒</button></div><div aria-live="polite"></div><div style="font-size:15px;line-height:1.75;margin-top:10px">先看頭頂正中，再看兩側與耳後。影片為 AI 生成示意，經絡標示可能有誤，請勿依圖找穴或按壓。</div><details style="margin-top:8px;line-height:1.8"><summary style="cursor:pointer;font-weight:600">本集導讀｜從頭頂看到耳後</summary><p>依中醫經絡理論，督脈經過頭頂正中，足太陽膀胱經在正中線兩側向後延伸。轉到頭側，足少陽膽經繞行耳周，手少陽三焦經也經過耳後。影片中的「肝膽經」並非單一經脈的標準名稱。</p><p>日常放鬆時，先讓雙肩自然垂下，感受頭皮的鬆緊。喜歡香氣的話，可把聞香紙放在舒適的距離，輕輕聞香。避免把未稀釋的精油直接塗在頭皮上，若有不適就停止。</p></details>';
    if(foot){
      card.style.background="#fff6e9";
      card.style.borderColor="#ead7bc";
      card.children[1].textContent="足部保暖與湧泉穴";
      card.querySelector("strong").textContent="第二集｜寒流來了，腳底湧泉穴保暖";
      card.children[4].textContent="天冷時，跟著影片用掌心輕柔搓暖腳底，再穿上乾爽的襪子。";
      card.querySelector("details").innerHTML="<summary style='cursor:pointer;font-weight:600'>本集導讀｜湧泉穴在哪裡？</summary><p>輕輕蜷起腳趾，看看腳底前段的凹陷。從第二、三腳趾間的趾縫連到腳跟，湧泉穴約在這條線前段三分之一處。</p><p>雙手乾搓也可以。使用精油前請依產品標示適當稀釋，避開傷口。腳底若有麻木、紅腫或疼痛，請先暫停按摩。穿襪前擦掉多餘的油，避免滑倒。</p>";
    }
    const button=card.querySelector("button"), area=card.querySelector("[aria-live]");
    const label=foot?"▶ 觀看影片 · 25 秒":"▶ 觀看影片 · 15 秒";
    button.textContent=label;
    const main=document.querySelector("main");
    if(main) main.prepend(card);
    else document.body.prepend(card);
    let url;
    function close(){
      area.querySelector("video")?.pause();
      area.replaceChildren();
      if(url) URL.revokeObjectURL(url);
      url=null;
      button.textContent=label;
    }
    window.addEventListener("pagehide",close);
    button.onclick=()=>{
      if(url) return close();
      const channel=new MessageChannel();
      button.disabled=true;
      button.textContent="載入中…";
      channel.port1.onmessage=({data})=>{
        channel.port1.close();
        button.disabled=false;
        if(!data){
          close();
          area.textContent="影片暫時無法播放，請重新登入後再試。";
          return;
        }
        const video=document.createElement("video");
        video.controls=video.playsInline=true;
        video.setAttribute("aria-label",card.querySelector("strong").textContent);
        video.style.cssText="display:block;width:100%;height:auto;max-height:60vh;margin:14px auto 0;border-radius:12px;background:#172b24";
        video.src=url=URL.createObjectURL(data);
        area.replaceChildren(video);
        button.textContent="收起影片";
        video.play().catch(()=>{});
      };
      parent.postMessage({type:"series-video",foot},"*",[channel.port2]);
    };
    }
  }

  function closeMember() {
    overlay.classList.add("hidden");
    overlay.setAttribute("aria-hidden", "true");
    overlay.replaceChildren();
  }

  function renderShell() {
    overlay.replaceChildren();
    const shade = element("div", "member-shade");
    shade.dataset.memberClose = "";
    const modal = element("section", "member-modal");
    modal.setAttribute("role", "dialog");
    modal.setAttribute("aria-modal", "true");
    modal.setAttribute("aria-label", "LINE 會員中心");
    const close = element("button", "member-close", "×");
    close.type = "button";
    close.setAttribute("aria-label", "關閉");
    close.dataset.memberClose = "";
    const content = element("div", "member-content");
    modal.append(close, content);
    overlay.append(shade, modal);
    return content;
  }

  function renderLoading() {
    const content = renderShell();
    content.append(element("div", "member-spinner"));
  }

  function renderSetupPending() {
    const content = renderShell();
    content.append(
      element("div", "member-kicker", "MEMBER ACCESS"),
      element("h2", "", "會員中心準備中"),
      element("p", "member-intro", "LINE 登入介面已完成，目前正在連接安全的會員資料庫。完成後就能從這裡登入與查看開通狀態。"),
      note("會員姓名、付款與分類資料不會存放在這個公開網站。")
    );
  }

  function renderSignedOut(message = "") {
    const content = renderShell();
    content.append(
      element("div", "member-kicker", "MEMBER ACCESS"),
      element("h2", "", "LINE 會員登入"),
      element("p", "member-intro", "用 LINE 確認身分後，即可查看自己的開通狀態。尚未綁定的帳號請等待管理員核對。")
    );
    if (message || loginError) {
      content.append(element("div", "member-error", message || loginErrorMessage(loginError)));
      loginError = "";
    }
    const actions = element("div", "member-actions");
    const login = element("button", "member-primary", "使用 LINE 登入");
    login.type = "button";
    login.addEventListener("click", () => {
      location.href = `${apiBaseUrl}/auth/line/start`;
    });
    actions.append(login);
    content.append(actions, note("本站只取得 LINE 的基本個人檔案與識別碼，不要求電子郵件。"));
  }

  function renderMember(me) {
    const content = renderShell();
    content.append(element("div", "member-kicker", "MEMBER ACCESS"), element("h2", "", "會員中心"));

    const profile = element("div", "member-profile");
    if (me.profile.pictureUrl) {
      const image = document.createElement("img");
      image.src = me.profile.pictureUrl;
      image.alt = "";
      image.referrerPolicy = "no-referrer";
      profile.append(image);
    }
    const profileText = element("div");
    profileText.append(element("b", "", me.profile.displayName), element("span", "", "已使用 LINE 安全登入"));
    profile.append(profileText);
    content.append(profile);

    const membership = me.membership || { state: "link_required" };
    const status = element("div", "member-status");
    status.dataset.state = membership.state;

    if (membership.state === "active") {
      const expiry = formatDate(membership.expiresAt);
      const read = element("button","member-primary","進入會員閱讀區");
      const info = element("p","",expiry ? "會員期限至 " + expiry : "請確認會員期限");
      read.onclick = async () => {
        read.disabled = true;
        info.textContent = "正在核對閱讀資格…";
        try {
          const data = await api("/api/reader");
          if (!read.isConnected || !data.html || !(data.remaining > 0)) throw Error();
          const frame = element("iframe");
          frame.title = "馨香守護會員閱讀區";
          frame.setAttribute("sandbox","allow-scripts allow-popups");
          frame.width = String(document.documentElement.clientWidth);
          frame.style.cssText = "display:block;width:100%;max-width:100%;min-width:0;min-height:0;flex:1 1 auto;border:0;background:white";
          frame.srcdoc = prepareReaderHtml(data.html);
          const panel = element("div");
          panel.style.cssText = "position:fixed;inset:0;background:#faf8ef;display:flex;flex-direction:column;z-index:1000";
          const back = element("button","member-secondary","返回會員中心");
          back.onclick = () => openMember();
          panel.append(back,frame);
          overlay.replaceChildren(panel);
          const sendSize = () => frame.contentWindow?.postMessage({
            type: "aroma-reader-size", width: frame.clientWidth, height: frame.clientHeight
          }, "*");
          frame.addEventListener("load", sendSize);
          const readerResize = new ResizeObserver(sendSize);
          readerResize.observe(frame);
          const serveVideo=async event=>{
            if(event.source!==frame.contentWindow || event.data?.type!=="series-video" || !frame.isConnected) return;
            const port=event.ports[0];
            if(!port) return;
            try {
              if(!token || Date.now()>=deadline) throw Error();
              const response=await fetch("https://aroma-guardian-video.rely1996.workers.dev/"+(event.data.foot===true?"yongquan.mp4":"head-care.mp4"),{
                headers:{authorization:"Bearer "+token},cache:"no-store",redirect:"error",signal:AbortSignal.timeout(30000)
              });
              if(!response.ok || !response.headers.get("content-type")?.startsWith("video/")) throw Error();
              const blob=await response.blob();
              if(frame.isConnected && Date.now()<deadline) port.postMessage(blob);
            } catch {port.postMessage(null);}
            finally {port.close();}
          };
          window.addEventListener("message",serveVideo);
          const readerRemoval = new MutationObserver(() => {
            if (!panel.isConnected) {
              window.removeEventListener("message",serveVideo);
              readerResize.disconnect();
              readerRemoval.disconnect();
            }
          });
          readerRemoval.observe(overlay, { childList: true, subtree: true });
          back.focus();
          function expire(){
            if (!panel.isConnected) return;
            if (Date.now() >= deadline) closeMember();
            else setTimeout(expire,Math.min(60000, deadline-Date.now()));
          }
          const deadline = Date.now()+data.remaining*1000;
          expire();
        } catch(e) {
          info.textContent = e.status===403 ? "請聯絡管理員確認綁定、繳費及期限。" :
            e.status===401 ? "登入已失效，請重新登入。" : "閱讀區維護中，請稍後再試，無須重複繳費。";
          if(e.status===401) clearToken();
        } finally { read.disabled=false; }
      };
      if (me.readerAvailable) status.append(info,read);
      else status.append(element("b","","會員閱讀區維護中"),element("p","","目前無法閱讀，無須重複繳費或開通。"));
    } else if (membership.state === "payment_required") {
      status.append(
        element("b", "", "等待付款確認"),
        element("p", "", `本次會員費為 NT$${Number(membership.supportAmount || 0).toLocaleString("zh-TW")}。請依公告方式付款並保留紀錄，再通知管理員核對；確認後資格期間才開始計算。`)
      );
    } else if (membership.state === "pending_review") {
      status.append(
        element("b", "", "LINE 名稱核對中"),
        element("p", "", `請等待管理員核對「${membership.submittedName || "你的 LINE 顯示名稱"}」。`)
      );
    } else if (membership.state === "disabled") {
      status.append(
        element("b", "", "目前尚未開通"),
        element("p", "", "請聯絡管理員確認會員狀態。畫面不會公開顯示你的後台分類原因。")
      );
    } else {
      status.append(
        element("b", "", "正在比對 LINE 名稱"),
        element("p", "", "請聯絡管理員核對你的 LINE 帳號。")
      );
    }
    content.append(status);

    const actions = element("div", "member-actions");
    if (me.isAdmin) {
      const admin = element("button", "member-primary", "管理會員核對");
      admin.type = "button";
      admin.addEventListener("click", openAdmin);
      actions.append(admin);
    }
    const logout = element("button", "member-secondary", "登出會員中心");
    logout.type = "button";
    logout.addEventListener("click", async () => {
      try {
        await api("/api/logout", { method: "POST", body: {} });
      } catch {
        // Local logout still completes if the network is unavailable.
      }
      clearToken();
      renderSignedOut("已安全登出。");
    });
    actions.append(logout);
    content.append(actions, note("畫面只顯示你的開通進度；內部分類與判定原因僅限管理員查看。"));
  }

  async function openAdmin() {
    renderLoading();
    try {
      const dashboard = await api("/api/admin/dashboard");
      renderAdmin(dashboard);
    } catch (error) {
      const content = renderShell();
      content.append(
        element("h2", "", "會員核對暫時無法開啟"),
        element("div", "member-error", error.message || "請稍後再試。")
      );
      const actions = element("div", "member-actions");
      const back = element("button", "member-secondary", "返回會員中心");
      back.type = "button";
      back.addEventListener("click", () => openMember());
      actions.append(back);
      content.append(actions);
    }
  }

  function renderAdmin(dashboard) {
    const content = renderShell();
    content.append(
      element("div", "member-kicker", "ADMIN REVIEW"),
      element("h2", "", "會員核對"),
      element("p", "member-intro", "綁定前請另行確認本人身分，請勿只依 LINE 顯示名稱判斷。")
    );

    const requests = Array.isArray(dashboard.pendingRequests) ? dashboard.pendingRequests : [];
    const members = Array.isArray(dashboard.members) ? dashboard.members : [];
    const paidMembers = members.filter(member => member.paymentStatus === "paid");
    const linkedMembers = members.filter(member => member.isLinked);
    const unlinkedMembers = members.filter(member => !member.isLinked);
    const summary = element("div", "member-admin-summary");
    summary.append(
      summaryItem(requests.length, "待核對"),
      summaryItem(paidMembers.length, "已付款"),
      summaryItem(linkedMembers.length, "已綁定"),
      summaryItem(unlinkedMembers.length, "未綁定")
    );
    content.append(summary);

    const admin = element("div", "member-admin");
    if (!requests.length) {
      admin.append(note("目前沒有等待核對的姓名申請。"));
    } else {
      const availableMembers = members.filter(member => !member.isLinked);
      requests.forEach(request => admin.append(buildReviewCard(request, availableMembers)));
    }

    const waitingPayment = members.filter(member => member.accessStatus === "payment_required");
    if (waitingPayment.length) {
      waitingPayment.sort((a,b)=>Number(b.id)-Number(a.id));
      const heading=element("h3","","等待付款確認");
      const search=element("input");
      search.type="search";
      search.placeholder="搜尋待開通姓名，可只輸入一兩個字";
      search.setAttribute("aria-label","搜尋待開通姓名");
      search.style.cssText="width:100%;box-sizing:border-box;padding:12px;border-radius:12px;border:1px solid #739a83;font:inherit";
      const count=element("div","member-intro");
      count.setAttribute("aria-live","polite");
      const list = element("div", "member-list");
      waitingPayment.forEach(member => {
        const row = element("div", "member-list-row");
        const text = element("div");
        text.append(
          element("b", "", member.formalName),
          element("span", "", `支持費 NT$${Number(member.supportAmount).toLocaleString("zh-TW")} · ${member.isLinked ? "已綁定 LINE" : "尚未綁定"}`)
        );
        const paid = element("button", "member-mini", "確認已付款");
        paid.type = "button";
        paid.addEventListener("click", () => updatePayment(member.id, paid));
        row.append(text, paid);
        list.append(row);
      });
      const rows=Array.from(list.children);
      const groupIds=new Set([22,19,157,126,95,60,213,32,94,226,234,169,210,216,61,119,139,121,154,80,83,6,116,45,158,102,39,92,113,48,18,201,96,97,166,232,194,191,178,200,29,152,52,227,153,233]);
      const more=element("button","member-secondary");
      more.type="button";
      let expanded=false;
      const refresh=()=>{
        const q=search.value.replace(/\s/g,"").toLowerCase();
        let n=0;
        rows.forEach((row,i)=>{
          const m=waitingPayment[i], id=Number(m.id);
          const match=q ? (m.formalName||"").replace(/\s/g,"").toLowerCase().includes(q) : id>=238||groupIds.has(id);
          if(match)n++;
          row.style.display=match&&(expanded||n<=8)?"":"none";
        });
        count.textContent=q ? (n?"搜尋結果 "+n+" 人":"查無待確認紀錄，請核對姓名或查看已付款名單。") :
          (n?"群組與新登記 · 顯示 "+(expanded?n:Math.min(n,8))+" / "+n+" 人":"目前群組無待確認會員。");
        more.style.display=n>8?"":"none";
        more.textContent=expanded?"收起名單":"再顯示 "+(n-8)+" 人";
      };
      search.placeholder="搜尋姓名（含舊名單）";
      search.oninput=()=>{expanded=false;refresh()};
      more.onclick=()=>{expanded=!expanded;refresh();if(!expanded)heading.scrollIntoView()};
      refresh();
      admin.append(heading,search,count,list,more);
    }

    for(const [title,items,empty] of [
      ["已付款名單",paidMembers,"目前沒有已付款會員。"],
      ["已綁定 LINE 名單",linkedMembers,"目前沒有已綁定 LINE 的會員。"],
      ["尚未綁定 LINE 名單",unlinkedMembers,"目前所有會員都已完成 LINE 綁定。"]
    ]){
      const fold=element("details");
      const label=element("summary","",title+"（"+items.length+" 人）");
      label.style.cssText="cursor:pointer;padding:12px;font-weight:600";
      fold.append(label,buildMemberTable(title,items,empty));
      admin.append(fold);
    }
    content.append(admin);
    const actions = element("div", "member-actions");
    const back = element("button", "member-secondary", "返回會員中心");
    back.type = "button";
    back.addEventListener("click", () => openMember());
    actions.append(back);
    content.append(actions);
  }

  function buildMemberTable(title, members, emptyMessage) {
    const section = element("section", "member-admin-section");
    const heading = element("div", "member-admin-section-head");
    heading.append(element("h3", "", title), element("span", "", `${members.length} 人`));
    section.append(heading);
    if (!members.length) {
      section.append(note(emptyMessage));
      return section;
    }

    const table = element("div", "member-admin-table");
    table.setAttribute("role", "table");
    table.setAttribute("aria-label", title);
    const header = element("div", "member-admin-table-row member-admin-table-head");
    header.setAttribute("role", "row");
    ["會員姓名", "等級", "付款", "LINE", "資格到期"].forEach(label => {
      const cell = element("b", "", label);
      cell.setAttribute("role", "columnheader");
      header.append(cell);
    });
    table.append(header);
    members.forEach(member => {
      const row = element("div", "member-admin-table-row");
      row.setAttribute("role", "row");
      const cells = [
        element("span", "member-admin-name", member.formalName),
        element("span", "", member.tierLabel || (Number(member.supportAmount) === 100 ? "乳香會員" : "檸檬會員")),
        element("span", "", member.paymentStatus === "paid" ? "已付款" : `待付款 NT$${Number(member.supportAmount || 0).toLocaleString("zh-TW")}`),
        element("span", "", member.isLinked ? "已綁定" : "未綁定"),
        element("span", "", formatDate(member.expiresAt) || "尚未開始")
      ];
      cells.forEach(cell => cell.setAttribute("role", "cell"));
      row.append(...cells);
      table.append(row);
    });
    section.append(table);
    return section;
  }

  function buildReviewCard(request, members) {
    const card = element("article", "member-admin-card");
    card.append(
      element("h3", "", request.lineDisplayName),
      element("p", "", "系統未找到唯一且尚未綁定的同名會員，請從名單中選擇。")
    );
    const select = document.createElement("select");
    select.setAttribute("aria-label", `選擇 ${request.formalName} 對應的會員`);
    const placeholder = document.createElement("option");
    placeholder.value = "";
    placeholder.textContent = "選擇名單中的對應會員";
    select.append(placeholder);
    members.forEach(member => {
      const option = document.createElement("option");
      option.value = String(member.id);
      option.textContent = `${member.formalName}｜NT$${Number(member.supportAmount).toLocaleString("zh-TW")}`;
      select.append(option);
    });
    card.append(select);
    const actions = element("div", "member-actions");
    const approve = element("button", "member-primary", "核對並綁定");
    approve.type = "button";
    approve.addEventListener("click", () => reviewLink(request.id, "approve", Number(select.value), approve));
    const reject = element("button", "member-secondary", "退回申請");
    reject.type = "button";
    reject.addEventListener("click", () => reviewLink(request.id, "reject", null, reject));
    actions.append(approve, reject);
    card.append(actions);
    return card;
  }

  async function reviewLink(requestId, action, memberId, buttonNode) {
    if (action === "approve" && (!Number.isInteger(memberId) || memberId < 1)) {
      window.alert("請先選擇名單中的對應會員。");
      return;
    }
    buttonNode.disabled = true;
    try {
      await api(`/api/admin/link-requests/${requestId}/${action}`, {
        method: "POST",
        body: action === "approve" ? { memberId } : {}
      });
      await openAdmin();
    } catch (error) {
      window.alert(error.message || "處理失敗，請稍後再試。");
      buttonNode.disabled = false;
    }
  }

  async function updatePayment(memberId, buttonNode) {
    buttonNode.disabled = true;
    try {
      await api(`/api/admin/members/${memberId}`, {
        method: "PATCH",
        body: { paymentStatus: "paid", accessStatus: "active" }
      });
      await openAdmin();
    } catch (error) {
      window.alert(error.message || "處理失敗，請稍後再試。");
      buttonNode.disabled = false;
    }
  }

  function summaryItem(value, label) {
    const item = element("div");
    item.append(element("b", "", String(value)), element("span", "", label));
    return item;
  }

  function formatDate(value) {
    const seconds = Number(value);
    if (!Number.isFinite(seconds) || seconds <= 0) return "";
    return new Intl.DateTimeFormat("zh-TW", { year: "numeric", month: "2-digit", day: "2-digit" })
      .format(new Date(seconds * 1000));
  }

  async function exchange(code) {
    const response = await api("/api/session/exchange", {
      method: "POST",
      body: { code },
      authenticated: false
    });
    token = response.token;
    sessionStorage.setItem(storageKey, token);
  }

  async function api(path, options = {}) {
    const headers = { "content-type": "application/json" };
    if (options.authenticated !== false && token) headers.authorization = `Bearer ${token}`;
    const response = await fetch(`${apiBaseUrl}${path}`, {
      method: options.method || "GET",
      headers,
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
      cache: "no-store"
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      const error = new Error(data.error || "目前無法連線，請稍後再試。");
      error.status = response.status;
      throw error;
    }
    return data;
  }

  function clearToken() {
    token = "";
    sessionStorage.removeItem(storageKey);
    localStorage.removeItem(storageKey);
  }

  function element(tagName, className = "", text = "") {
    const node = document.createElement(tagName);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
  }

  function note(text) {
    return element("div", "member-note", text);
  }

  function loginErrorMessage(code) {
    const messages = {
      cancelled: "你已取消 LINE 登入。",
      expired: "登入時間已超過，請重新登入。",
      invalid_callback: "登入資料不完整，請重新登入。",
      line_exchange_failed: "LINE 登入暫時失敗，請稍後再試。",
      identity_failed: "無法確認 LINE 身分，請重新登入。"
    };
    return messages[code] || "登入未完成，請重新試一次。";
  }
})();

