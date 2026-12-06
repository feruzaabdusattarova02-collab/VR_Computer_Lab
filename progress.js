
const VRProgress = {
  key: "vr-computer-lab-professional-v2",
  oldKey: "vr-computer-lab-v2",

  save(data) {
    try {
      localStorage.setItem(this.key, JSON.stringify(data));
      return true;
    } catch (error) {
      console.error("Progressni saqlashda xato:", error);
      return false;
    }
  },

  load() {
    try {
      let raw = localStorage.getItem(this.key);

      // Eski versiyadagi progressni saqlab qolish
      if (!raw) {
        const oldRaw = localStorage.getItem(this.oldKey);

        if (oldRaw) {
          const oldData = JSON.parse(oldRaw);

          raw = JSON.stringify({
            step: Number(oldData.step) || 0,
            errors: Number(oldData.errors) || 0,
            elapsed: Number(oldData.elapsed) || 0,
            startedAt: Number.isFinite(oldData.startedAt)
              ? oldData.startedAt
              : null,
            completed: oldData.completed === true,
            medals: [],
            history: [],
            mode: "training"
          });

          localStorage.setItem(this.key, raw);
        }
      }

      if (!raw) return null;

      const data = JSON.parse(raw);

      const step = Number(data.step);
      const errors = Number(data.errors);
      const elapsed = Number(data.elapsed);

      if (!Number.isInteger(step) || step < 0 || step > 5) {
        return null;
      }

      if (!Number.isFinite(errors) || errors < 0) {
        return null;
      }

      if (!Number.isFinite(elapsed) || elapsed < 0) {
        return null;
      }

      return {
        step,
        errors,
        elapsed,
        startedAt: Number.isFinite(data.startedAt)
          ? data.startedAt
          : null,
        completed: data.completed === true,
        medals: Array.isArray(data.medals) ? data.medals : [],
        history: Array.isArray(data.history)
          ? data.history.slice(-10)
          : [],
        mode: ["training", "explore", "fault"].includes(data.mode)
          ? data.mode
          : "training"
      };

    } catch (error) {
      console.error("Progressni tiklashda xato:", error);
      return null;
    }
  },

  clear() {
    try {
      localStorage.removeItem(this.key);
      localStorage.removeItem(this.oldKey);
    } catch (error) {
      console.error("Progressni tozalashda xato:", error);
    }
  }
};
