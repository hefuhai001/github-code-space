import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';

import RepoListPage from './RepoListPage';

function renderPage(initialEntry: string) {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <RepoListPage />
    </MemoryRouter>,
  );
}

describe('RepoListPage', () => {
  it('渲染所有示例仓库卡片', async () => {
    renderPage('/');
    expect(await screen.findByText('hello-world')).toBeInTheDocument();
    expect(screen.getByText('awesome-site')).toBeInTheDocument();
    expect(screen.getByText('data-tools')).toBeInTheDocument();
    expect(screen.getByText('ts-playground')).toBeInTheDocument();
  });

  it('根据搜索词过滤仓库', async () => {
    renderPage('/?q=hello');
    expect(await screen.findByText('hello-world')).toBeInTheDocument();
    expect(screen.queryByText('data-tools')).not.toBeInTheDocument();
    expect(screen.queryByText('ts-playground')).not.toBeInTheDocument();
  });

  it('无匹配结果时显示空状态', async () => {
    renderPage('/?q=zzz-nothing');
    expect(await screen.findByText(/没有找到与/)).toBeInTheDocument();
  });
});
