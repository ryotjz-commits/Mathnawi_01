# Matsnawi Jilid 1 Android branding

Folder `app/src/main/res` berisi launcher icon Android (legacy + adaptive) dan splash screen native.
Workflow GitHub Actions menyalin resource ini setelah `npx cap sync android` dan sebelum Gradle build.
Jika project Android dibuat manual, salin isi `app/src/main/res/` ke `android/app/src/main/res/`.
