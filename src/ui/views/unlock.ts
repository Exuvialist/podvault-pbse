import type { AppContext } from '../../app.js';
import { loginWithSolid } from '../../storage/solid-auth.js';
import { getStandaloneDecryptorHtml } from './decryptor-template.js';
import { btn, downloadText, field, h, input, toast } from './helpers.js';

const MIN_PASSPHRASE = 12;

export async function unlockView(ctx: AppContext): Promise<HTMLElement> {
  if (ctx.settings.storageMode === 'solid' && !ctx.settings.podUrl.trim()) {
    return welcomeChoice(ctx);
  }
  const exists = await ctx.service.exists();
  return exists ? unlockExisting(ctx) : createNew(ctx);
}

function welcomeChoice(ctx: AppContext): HTMLElement {
  const issuerOrWebId = input({
    type: 'url',
    value: ctx.settings.webId || 'https://solidcommunity.net',
    placeholder: 'https://solidcommunity.net atau WebID Anda',
    spellcheck: false,
  });

  const loginBtn = btn('Login via WebID Solid Pod', 'primary', undefined, { type: 'submit' });
  const loginForm = h(
    'form',
    { class: 'auth-form' },
    field(
      'WebID atau Penyedia Solid',
      issuerOrWebId,
      'Masukkan https://solidcommunity.net atau WebID lengkap Anda (misal https://nama.solidcommunity.net/profile/card#me).',
    ),
    loginBtn,
  );

  loginForm.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    loginBtn.disabled = true;
    try {
      await loginWithSolid(issuerOrWebId.value);
    } catch (err) {
      toast(`Gagal login Solid Pod: ${(err as Error).message}`, 'err', 6000);
      loginBtn.disabled = false;
    }
  });

  const createOptions = h(
    'div',
    { class: 'stack gap-2', hidden: true },
    h(
      'p',
      { class: 'muted small' },
      'Penyimpanan utama PodVault adalah Solid Pod. Pilih lokasi penyimpanan brankas baru Anda:',
    ),
    btn('Buat Brankas di Solid Pod (Utama)', 'primary', async () => {
      try {
        await loginWithSolid(issuerOrWebId.value);
      } catch (err) {
        toast(`Gagal memulai login Solid: ${(err as Error).message}`, 'err', 6000);
      }
    }),
    btn('Buat Brankas Lokal (IndexedDB)', 'ghost', async () => {
      await ctx.switchToLocal();
      ctx.rerender();
    }),
  );

  const createToggleBtn = btn('Buat Brankas Baru', 'ghost', () => {
    createOptions.hidden = !createOptions.hidden;
  });

  return authShell(
    h(
      'div',
      { class: 'stack gap-2' },
      h('h2', { class: 'auth-title' }, 'Mulai dengan PodVault'),
      h('p', { class: 'muted' }, 'Penyimpanan utama terhubung ke Solid Pod Anda. Pilih cara masuk:'),
      loginForm,
      h('p', { class: 'small muted' }, 'Belum punya Solid Pod? ', h('a', { href: 'https://solidcommunity.net/.account/login/password/register/', target: '_blank', rel: 'noopener noreferrer', class: 'link' }, 'Daftar gratis di solidcommunity.net ↗')),
      h('hr', { class: 'divider' }),
      createToggleBtn,
      createOptions,
    ),
    h(
      'div',
      { class: 'auth-footer' },
      h('span', { class: 'muted' }, 'Penyimpanan utama: Solid Pod (WebID)'),
      h('a', { href: '#/settings', class: 'link' }, 'Pengaturan'),
    ),
  );
}

function authShell(inner: HTMLElement, footer?: HTMLElement): HTMLElement {
  const offlineDecryptor = h(
    'div',
    { class: 'stack gap-1' },
    h('hr', { class: 'divider' }),
    h('p', { class: 'small muted' }, 'Bebas vendor lock-in: mau berhenti memakai aplikasi web PodVault? Unduh alat dekripsi offline mandiri.'),
    btn('Unduh Offline Decryptor (.html)', 'ghost', () => {
      downloadText('podvault-offline-decryptor.html', getStandaloneDecryptorHtml(), 'text/html');
      toast('Offline Decryptor (.html) diunduh', 'ok');
    }),
  );

  return h(
    'div',
    { class: 'auth-wrap' },
    h(
      'div',
      { class: 'auth-card card' },
      h(
        'div',
        { class: 'auth-brand' },
        h('span', { class: 'seal', 'aria-hidden': 'true' }, '◈'),
        h('div', {}, h('h1', { class: 'wordmark' }, 'PodVault'), h('p', { class: 'muted auth-tag' }, 'Brankas dokumen kedaulatan mandiri')),
      ),
      inner,
      footer ?? null,
      offlineDecryptor,
    ),
    h('p', { class: 'auth-legal muted' }, 'Kunci tidak pernah meninggalkan perangkat ini. Tidak ada server yang dapat membaca dokumen Anda.'),
  );
}

function storageFooter(ctx: AppContext): HTMLElement {
  return h(
    'div',
    { class: 'auth-footer' },
    h('span', { class: 'muted' }, `Penyimpanan: ${ctx.storageLabel}`),
    h(
      'a',
      { href: '#/settings', class: 'link' },
      'Ubah',
    ),
  );
}

function createNew(ctx: AppContext): HTMLElement {
  const webId = input({
    type: 'url',
    placeholder: 'https://demo.pod/profile#me',
    value: ctx.solidWebId || ctx.settings.webId || '',
    autocomplete: 'off',
    spellcheck: false,
  });
  const pass = input({ type: 'password', placeholder: 'Minimal 12 karakter', autocomplete: 'new-password' });
  const confirm = input({ type: 'password', placeholder: 'Ulangi passphrase', autocomplete: 'new-password' });
  const hint = h('p', { class: 'field-hint' }, 'Passphrase menurunkan kunci enkripsi (PBKDF2 600.000 iterasi). Tidak ada reset — gunakan Recovery Sheet.');

  const form = h(
    'form',
    { class: 'auth-form' },
    field('WebID', webId, 'Identitas Solid Anda. Boleh berupa URL apa pun untuk demo lokal.'),
    field('Passphrase', pass),
    field('Konfirmasi passphrase', confirm),
    hint,
    btn('Buat brankas', 'primary', undefined, { type: 'submit' }),
  );

  form.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const p = pass.value;
    if (p.length < MIN_PASSPHRASE) return toast(`Passphrase minimal ${MIN_PASSPHRASE} karakter`, 'err');
    if (p !== confirm.value) return toast('Konfirmasi passphrase tidak cocok', 'err');
    const id = webId.value.trim();
    if (!id) return toast('WebID wajib diisi', 'err');
    const submit = form.querySelector('button');
    if (submit) submit.disabled = true;
    try {
      await ctx.service.create(p, id);
      ctx.updateSettings({ webId: id });
      toast('Brankas dibuat. Simpan Recovery Sheet segera.', 'ok', 6000);
      ctx.navigate('#/vault');
    } catch (err) {
      if ((err as Error).message === 'vault-sudah-ada') {
        toast('Brankas sudah ada di penyimpanan ini', 'err');
        ctx.rerender();
      } else {
        toast(`Gagal membuat brankas: ${(err as Error).message}`, 'err', 6000);
      }
      if (submit) submit.disabled = false;
    }
  });

  return authShell(
    h(
      'div',
      {},
      h('h2', { class: 'auth-title' }, 'Buat brankas baru'),
      h('p', { class: 'muted' }, 'Dokumen dienkripsi di peramban sebelum menyentuh penyimpanan.'),
      form,
    ),
    storageFooter(ctx),
  );
}

function unlockExisting(ctx: AppContext): HTMLElement {
  const pass = input({ type: 'password', placeholder: 'Passphrase brankas', autocomplete: 'current-password' });
  const form = h('form', { class: 'auth-form' }, field('Passphrase', pass), btn('Buka brankas', 'primary', undefined, { type: 'submit' }));

  form.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const submit = form.querySelector('button');
    if (submit) submit.disabled = true;
    try {
      await ctx.service.unlock(pass.value);
      pass.value = '';
      ctx.navigate('#/vault');
    } catch (err) {
      const msg = (err as Error).message === 'passphrase-salah' ? 'Passphrase salah.' : `Gagal membuka: ${(err as Error).message}`;
      toast(msg, 'err');
      pass.select();
      if (submit) submit.disabled = false;
    }
  });

  const recovery = h(
    'div',
    { class: 'auth-alt' },
    h('a', { class: 'link', href: '#/recovery' }, 'Pulihkan dengan Recovery Sheet'),
    btn('Passkey (Fase 2)', 'ghost', undefined, { disabled: true, title: 'WebAuthn PRF dijadwalkan pada Fase 2' }),
  );

  return authShell(
    h('div', {}, h('h2', { class: 'auth-title' }, 'Buka brankas'), h('p', { class: 'muted' }, 'Masukkan passphrase untuk menurunkan kunci di perangkat ini.'), form, recovery),
    storageFooter(ctx),
  );
}
