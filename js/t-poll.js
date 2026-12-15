(() => {
    const poll = document.getElementById("t-poll");
    const local = ["localhost", "127.0.0.1", "[::1]"].includes(location.hostname);
    const endpoint = local ? "/api/t-poll" : poll.dataset.endpoint;
    if (!endpoint) return;

    const choices = poll.querySelector(".t-poll-choices");
    const buttons = Array.from(choices.querySelectorAll("button"));
    const status = poll.querySelector(".t-poll-status");
    const results = poll.querySelector(".t-poll-results");
    const key = "t-poll-v1";
    let ballot;
    try {
        const saved = JSON.parse(localStorage.getItem(key));
        if (typeof saved?.id === "string" && /^[0-9a-f-]{36}$/.test(saved.id) &&
            buttons.some(button => button.value === saved.answer)) ballot = saved;
    } catch { /* Voting also works when browser storage is unavailable. */ }

    async function vote(answer) {
        if (!ballot) ballot = { id: crypto.randomUUID(), answer };
        try {
            localStorage.setItem(key, JSON.stringify(ballot));
        } catch { /* Keep the ballot in memory for retries on this page. */ }
        buttons.forEach(button => { button.disabled = true; });
        status.textContent = "Loading results…";
        try {
            const response = await fetch(endpoint, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(ballot),
                signal: AbortSignal.timeout(12000)
            });
            if (!response.ok) throw new Error("Vote request failed");
            const { counts, selected } = await response.json();
            const total = buttons.reduce((sum, button) => sum + counts[button.value], 0);
            const rows = buttons.map(button => {
                const count = counts[button.value];
                const percent = Math.round(100 * count / total);
                const row = document.createElement("div");
                const label = document.createElement("span");
                label.textContent = button.textContent + (button.value === selected ? " · your vote" : "");
                const tally = document.createElement("span");
                tally.textContent = count + " (" + percent + "%)";
                const bar = document.createElement("progress");
                bar.max = total;
                bar.value = count;
                bar.setAttribute("aria-hidden", "true");
                row.append(label, tally, bar);
                return row;
            });
            choices.hidden = true;
            results.replaceChildren(...rows);
            status.textContent = "Results · " + total + (total === 1 ? " vote" : " votes");
        } catch {
            status.textContent = "Couldn’t load the results. Click your answer to retry.";
            buttons.forEach(button => { button.disabled = button.value !== ballot.answer; });
        }
    }

    buttons.forEach(button => button.addEventListener("click", () => vote(button.value)));
    poll.hidden = false;
    if (ballot) vote(ballot.answer);
})();
