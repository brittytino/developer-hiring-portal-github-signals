async function getStreak(username) {
  const res = await fetch(`https://ghchart.rshah.org/22c55e/${username}`);
  const svg = await res.text();
  
  const regex = /data-score="(\d+)"\s+data-date="(\d{4}-\d{2}-\d{2})"/g;
  let match;
  let currentStreak = 0;
  
  const days = [];
  while ((match = regex.exec(svg)) !== null) {
    days.push({
      score: parseInt(match[1], 10),
      date: match[2]
    });
  }
  
  days.reverse();
  
  let started = false;
  for (let i = 0; i < days.length; i++) {
    const day = days[i];
    if (day.score > 0) {
      started = true;
      currentStreak++;
    } else {
      if (i === 0) {
        continue;
      }
      break;
    }
  }
  
  console.log(`Streak for ${username}: ${currentStreak}`);
}

getStreak("brittytino");
