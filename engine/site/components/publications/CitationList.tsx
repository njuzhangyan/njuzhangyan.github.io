import { Fragment } from 'react';
import { holds } from '@/lib/origin';
import { venueOf } from '@/lib/paperList';
import type { Publication } from '@/types/publication';

function sourceOf(paper: Publication) {
    const { volume, issue, pages } = paper;
    const edition = (volume ?? '') + (issue ? `(${issue})` : '');
    return [venueOf(paper), edition, pages?.replace(/--/g, '–')].filter(Boolean).join(', ');
}

export default function CitationList({ publications }: { publications: Publication[] }) {
    return (
        <ol className="citation-list">
            {publications.map((paper) => (
                <li key={paper.id} {...holds(paper)}>
                    {paper.authors.map(({ name, isHighlighted }, index) => (
                        <Fragment key={index}>
                            {index > 0 && ', '}
                            {isHighlighted ? <strong>{name}</strong> : name}
                        </Fragment>
                    ))}
                    {paper.moreAuthors && ', et al.'}
                    {paper.year ? ` (${paper.year}). ` : '. '}
                    {paper.title}{/[.!?。！？]$/.test(paper.title) ? ' ' : '. '}
                    {sourceOf(paper)}.
                    {paper.badges?.some(({ label }) => label === 'In Chinese' || label === '中文论文') && ' (in Chinese)'}
                </li>
            ))}
        </ol>
    );
}
