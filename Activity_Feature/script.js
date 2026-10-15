fetch("campus_data.json")
  .then(response => response.json())
  .then(data => {

    const now = new Date();
    const day = now.toLocaleDateString("en-GB", { weekday: "long" });
    const values = data.Library.weekly_patterns[day];
    const value = values[(now.getHours() + 20) % 24];

    let status = "Moderate";
    let color = "moderate";

    if (value > 60) {
      status = "Busy";
      color = "busy";
    } else if (value < 20) {
      status = "Not Busy";
      color = "not-busy";
    }

    document.getElementById("status").textContent = status;
  });