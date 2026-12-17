'use strict';

// Ensure /categories/ and /tags/ overview index pages exist even without source markdown files
hexo.extend.generator.register('craft3d_taxonomy_index', function (locals) {
  const routes = [];
  const existingPaths = new Set((locals.pages || []).map(p => p.path));

  if (!existingPaths.has('categories/index.html')) {
    routes.push({
      path: 'categories/index.html',
      data: { title: '全部分类', type: 'categories', comment: false },
      layout: ['page']
    });
  }
  if (!existingPaths.has('tags/index.html')) {
    routes.push({
      path: 'tags/index.html',
      data: { title: '全部标签', type: 'tags', comment: false },
      layout: ['page']
    });
  }
  return routes;
});
