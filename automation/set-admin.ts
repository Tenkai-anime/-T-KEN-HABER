import { admin } from './admin';
const email = process.argv[2];
if (!email) { console.error('Kullanım: npm run set-admin -- eposta@ornek.com [--remove]'); process.exit(1); }
const { auth, db } = admin();
const user = await auth.getUserByEmail(email);
if (!user.emailVerified) { console.error('Önce bu hesabın e-posta adresi doğrulanmalı.'); process.exit(1); }
const remove = process.argv.includes('--remove');
await auth.setCustomUserClaims(user.uid, { ...user.customClaims, admin: !remove });
await db.collection('audit').add({ at: Date.now(), by: 'set-admin', action: remove ? 'admin kaldırıldı' : 'admin verildi', target: user.uid });
console.log('Tamam. Kullanıcı çıkış yapıp yeniden giriş yapmalı.');
