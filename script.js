const API_URL = "https://dltxfoqcgtsbphkvlwvq.supabase.co";
const API_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRsdHhmb3FjZ3RzYnBoa3Zsd3ZxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Njc1NDQwNDcsImV4cCI6MjA4MzEyMDA0N30.w1SFaA4ttlknSP3CCHsCblIF4qnIJtQPsXTC6J03rwU";

let childId = null;

const headers = {
  'Authorization': `Bearer ${API_KEY}`,
  'Content-Type': 'application/json',
  'apikey': API_KEY
};

function showMsg(text, type) {
  const err = document.getElementById("msgError");
  err.style.color = type === "success" ? "green" : "red";
  err.textContent = text;
  
  setTimeout(() => {
    err.textContent = "";
  }, 5000);
}

function checkPhone(phone) {
  const clean = phone.replace(/\s/g, '');
  return /^(\+994|0)[0-9]{9}$/.test(clean);
}

function loadChild() {
  fetch(`${API_URL}/functions/v1/get-child-profile`, { headers })
    .then(res => res.json())
    .then(data => {
      if (data.error) {
        console.error("Xəta:", data.error);
        return;
      }

      childId = data.id;

      document.getElementById("childName").textContent = data.name || "Məlumat yoxdur";
      document.querySelector(".age").textContent = `${data.age || "-"} yaş`;
      document.querySelector(".blood").textContent = data.blood_type || "-";

      if (data.photo_url) {
        document.getElementById("childPhoto").src = data.photo_url;
      }

      const warnings = [];
      if (data.allergies) warnings.push(data.allergies);
      if (data.medical_conditions) warnings.push(data.medical_conditions);
      
      if (warnings.length > 0) {
        document.querySelector(".warning p").textContent = warnings.join(". ");
      } else {
        document.querySelector(".warning p").textContent = "Xüsusi məlumat yoxdur";
      }

      const btns = document.querySelectorAll(".contact-btn");
      if (btns[0] && data.parent1_phone) {
        btns[0].href = `tel:${data.parent1_phone}`;
        btns[0].innerHTML = `${data.parent1_name || "Ana"}<br>${data.parent1_phone}`;
      }
      if (btns[1] && data.parent2_phone) {
        btns[1].href = `tel:${data.parent2_phone}`;
        btns[1].innerHTML = `${data.parent2_name || "Ata"}<br>${data.parent2_phone}`;
      }
    })
    .catch(err => {
      console.error("API xətası:", err);
      document.getElementById("childName").textContent = "Xəta baş verdi";
    });
}

document.getElementById("msgForm").addEventListener("submit", function(e) {
  e.preventDefault();

  const name = document.getElementById("userName").value.trim();
  const phone = document.getElementById("userPhone").value.trim();

  if (!name || name.length < 2) {
    showMsg("❌ Adınızı daxil edin", "error");
    return;
  }

  if (!phone) {
    showMsg("❌ Telefon nömrəsini daxil edin", "error");
    return;
  }

  if (!checkPhone(phone)) {
    showMsg("❌ Telefon formatı yanlışdır", "error");
    return;
  }

  if (!childId) {
    showMsg("❌ Uşaq məlumatı yüklənmədi", "error");
    return;
  }

  const btn = this.querySelector('button[type="submit"]');
  btn.disabled = true;
  btn.textContent = "Göndərilir...";

  fetch(`${API_URL}/functions/v1/send-message`, {
    method: 'POST',
    headers: headers,
    body: JSON.stringify({
      child_id: childId,
      visitor_name: name,
      visitor_phone: phone
    })
  })
    .then(res => res.json())
    .then(data => {
      if (data.error) {
        showMsg("❌ " + data.error, "error");
      } else {
        showMsg("✅ Mesaj göndərildi!", "success");
        this.reset();
      }
    })
    .catch(err => {
      console.error("Xəta:", err);
      showMsg("❌ Xəta baş verdi", "error");
    })
    .finally(() => {
      btn.disabled = false;
      btn.textContent = "Göndər";
    });
});

function sendLoc() {
  if (!childId) {
    alert("❌ Uşaq məlumatı yüklənmədi");
    return;
  }

  if (!navigator.geolocation) {
    alert("❌ Brauzer məkan dəstəkləmir");
    return;
  }

  const btn = event.target;
  btn.disabled = true;
  btn.textContent = "📍 Gözləyin...";

  navigator.geolocation.getCurrentPosition(
    pos => {
      const lat = pos.coords.latitude;
      const lng = pos.coords.longitude;

      fetch(`${API_URL}/functions/v1/save-location`, {
        method: 'POST',
        headers: headers,
        body: JSON.stringify({
          child_id: childId,
          latitude: lat,
          longitude: lng
        })
      })
        .then(res => res.json())
        .then(data => {
          if (data.error) {
            alert("❌ Məkan saxlanıla bilmədi");
          } else {
            alert("✅ Məkan göndərildi!\n\nEn: " + lat.toFixed(6) + "\nUzunluq: " + lng.toFixed(6));
          }
        })
        .catch(err => {
          console.error("Xəta:", err);
          alert("❌ Xəta baş verdi");
        })
        .finally(() => {
          btn.disabled = false;
          btn.textContent = "📍 Məkanımı göndər";
        });
    },
    error => {
      btn.disabled = false;
      btn.textContent = "📍 Məkanımı göndər";
      alert("❌ Məkan əldə edilə bilmədi");
      console.error("Xəta:", error);
    }
  );
}

window.addEventListener('DOMContentLoaded', loadChild);