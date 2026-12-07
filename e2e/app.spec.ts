import { expect, test, type Page } from '@playwright/test';
import { Document, Packer, Paragraph } from 'docx';

async function freshPage(page: Page) {
  await page.goto('/');
  await page.evaluate(() => localStorage.clear());
  await page.reload();
  await expect(page.locator('#resume-text')).toBeVisible();
}

test.describe('fluxo principal', () => {
  test('exemplo → otimização com streaming → score, destaques, antes x depois, kit e edição', async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(String(e)));

    await freshPage(page);
    await page.getByRole('button', { name: 'Testar com exemplo' }).first().click();
    await expect(page.locator('#resume-text')).toHaveValue(/Lucas Andrade/);
    await expect(page.locator('#job-description')).toHaveValue(/Full-Stack/);
    await expect(page.getByTestId('live-score')).toBeVisible();
    await expect(page.getByText(/Dicas para melhorar/)).toBeVisible();

    await page.getByRole('button', { name: 'Otimizar Currículo com IA' }).click();

    // Durante o streaming, a folha aparece parcialmente com o cursor de digitação
    const sheet = page.locator('#ats-printable-resume');
    await expect(sheet).toHaveAttribute('aria-busy', 'true');
    await expect(sheet).toContainText('LUCAS ANDRADE', { ignoreCase: true });

    // Resultado final
    await expect(page.getByTestId('score-card')).toBeVisible({ timeout: 15_000 });
    await expect(sheet).not.toHaveAttribute('aria-busy', 'true');
    await expect(sheet).toContainText('reduzindo o tempo em 40%');

    // Cobertura e destaque das palavras-chave da vaga
    await expect(page.getByTestId('keyword-coverage')).toContainText(/termos da vaga/);
    const marks = sheet.locator('mark[data-keyword]');
    expect(await marks.count()).toBeGreaterThan(0);
    await page.getByRole('switch', { name: /Destacar palavras-chave/ }).uncheck({ force: true });
    await expect(marks).toHaveCount(0);

    // Antes x Depois
    await page.getByRole('tab', { name: 'Antes x Depois' }).click();
    await expect(page.locator('#result-panel').getByText('Ajudei a diminuir o tempo de carregamento das páginas.')).toBeVisible();

    // Carta e LinkedIn sob demanda
    await page.getByRole('tab', { name: 'Carta & LinkedIn' }).click();
    await page.getByRole('button', { name: 'Gerar carta e LinkedIn' }).click();
    await expect(page.getByText('Desenvolvedor Full-Stack | React · Node.js · PostgreSQL')).toBeVisible();
    await expect(page.getByText(/Tenho interesse na vaga/)).toBeVisible();

    // Edição: Enter cria um novo tópico e a folha reflete a mudança
    await page.getByRole('tab', { name: 'Editar Campos' }).click();
    const bullets = page.getByLabel(/Tópicos da experiência Desenvolvedor Full-Stack Pleno/);
    await bullets.click();
    await page.keyboard.press('Control+End');
    await page.keyboard.type('\nAutomatizei testes com Vitest.');
    await page.getByRole('tab', { name: 'Folha A4' }).click();
    await expect(sheet).toContainText('Automatizei testes com Vitest.');

    // Persistência local: tudo volta após recarregar
    await page.reload();
    await expect(page.locator('#ats-printable-resume')).toContainText('Automatizei testes com Vitest.');
    await page.getByRole('tab', { name: 'Carta & LinkedIn' }).click();
    await expect(page.getByText(/Tenho interesse na vaga/)).toBeVisible();

    expect(errors).toEqual([]);
  });

  test('mostra erro amigável quando a IA está indisponível', async ({ page }) => {
    await freshPage(page);
    await page.locator('#resume-text').fill(`FORCE_UNAVAILABLE ${'currículo de teste '.repeat(10)}`);
    await page.getByRole('button', { name: 'Otimizar Currículo com IA' }).click();
    await expect(page.getByRole('status')).toContainText('sobrecarregados', { timeout: 15_000 });
    await expect(page.getByRole('button', { name: 'Otimizar Currículo com IA' })).toBeEnabled();
  });
});

test.describe('importação de arquivos', () => {
  test('extrai texto de PDF e DOCX no navegador', async ({ page, browser }) => {
    // PDF gerado pelo próprio Chromium
    const gen = await browser.newPage();
    await gen.setContent(
      '<h1>MARIA SOUZA</h1><p>maria@email.com</p><h2>E X P E R I Ê N C I A</h2><p>Desenvolvedora Sênior</p>'
    );
    const pdf = await gen.pdf();
    await gen.close();

    const docx = await Packer.toBuffer(
      new Document({
        sections: [{ children: [new Paragraph('JOÃO PEREIRA'), new Paragraph('Engenheiro de Dados')] }],
      })
    );

    await freshPage(page);
    const input = page.getByTestId('file-input');

    await input.setInputFiles({ name: 'cv.pdf', mimeType: 'application/pdf', buffer: pdf });
    await expect(page.locator('#resume-text')).toHaveValue(/MARIA SOUZA[\s\S]*EXPERIÊNCIA/);

    await input.setInputFiles({
      name: 'cv.docx',
      mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      buffer: docx,
    });
    await expect(page.locator('#resume-text')).toHaveValue(/JOÃO PEREIRA\s+Engenheiro de Dados/);

    await input.setInputFiles({ name: 'foto.png', mimeType: 'image/png', buffer: Buffer.from('x') });
    await expect(page.getByRole('status')).toContainText('PDF, .DOCX ou .TXT');
  });
});

test.describe('preferências', () => {
  test('troca o idioma da interface e o tema, e lembra das escolhas', async ({ page }) => {
    await freshPage(page);

    await page.getByRole('group', { name: 'Idioma da interface' }).getByRole('button', { name: 'EN' }).click();
    await expect(page.getByRole('button', { name: 'Optimize Resume with AI' })).toBeVisible();
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');

    await page.getByRole('button', { name: 'Switch to dark mode' }).click();
    await expect(page.locator('html')).toHaveClass(/dark/);

    await page.reload();
    await expect(page.getByRole('button', { name: 'Optimize Resume with AI' })).toBeVisible();
    await expect(page.locator('html')).toHaveClass(/dark/);
  });
});
