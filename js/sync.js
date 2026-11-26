const Cloud = {
  user: null,
  noPush: false,
  init(cb) {
    const c =
      typeof FIREBASE_CONFIG !== "undefined" &&
      FIREBASE_CONFIG.apiKey &&
      !FIREBASE_CONFIG.apiKey.startsWith("ISI");
    if (!c || !window.firebase) return cb(null, c ? "nosdk" : "nocfg");
    firebase.initializeApp(FIREBASE_CONFIG);
    this.auth = firebase.auth();
    this.db = firebase.firestore();
    this.auth.onAuthStateChanged((u) => {
      this.user = u;
      cb(u);
    });
  },
  login(e, p) {
    return this.auth.signInWithEmailAndPassword(e, p);
  },
  register(e, p) {
    return this.auth.createUserWithEmailAndPassword(e, p);
  },
  reset(e) {
    return this.auth.sendPasswordResetEmail(e);
  },
  logout() {
    return this.auth.signOut();
  },
  ref() {
    return this.db.collection("journals").doc(this.user.uid);
  },
  async pull() {
    const d = await this.ref().get();
    return d.exists ? JSON.parse(d.data().json) : null;
  },
  push(s) {
    clearTimeout(this.tm);
    this.tm = setTimeout(
      () =>
        this.ref()
          .set({ json: JSON.stringify(s) })
          .catch(() => {}),
      700,
    );
  },
};
