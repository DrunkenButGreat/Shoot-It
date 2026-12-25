const assert = require("node:assert/strict");
module.exports = async ({
  db,
  load,
  owner,
  outsider,
  a,
  b,
  params,
  request,
  signIn,
}) => {
  const suggest = load("src/lib/result-matching").suggestVersions,
    route = load("src/app/api/projects/[id]/production/route");
  assert.deepEqual(
    suggest(
      [
        { id: "a", filename: "IMG_A.RAW" },
        { id: "b", filename: "B.RAW" },
        { id: "c", filename: "b.jpeg" },
      ],
      [
        { id: "1", filename: "img_a_final_v2.jpg" },
        { id: "2", filename: "B-final.jpg" },
      ],
    ),
    { 1: "a" },
  );
  const target = await db.selectionImage.create({
    data: { projectId: a.id, filename: "studio.raw", path: "/demo" },
  });
  const files = await Promise.all(
    [a, a, b].map((p, i) =>
      db.resultFile.create({
        data: { projectId: p.id, filename: i + ".jpg", path: "/demo" },
      }),
    ),
  );
  const call = (body) => route.POST(request(body), params(a.id)),
    add = (...ids) =>
      call({
        action: "versions",
        links: ids.map((i) => ({ fileId: files[i].id, imageId: target.id })),
      });
  signIn(outsider);
  assert.equal((await add(0)).status, 403);
  signIn(owner);
  assert.equal((await add(0, 2)).status, 404);
  assert.equal(await db.resultVersion.count(), 0);
  assert.equal((await add(0)).status, 204);
  const approve = () => call({ action: "approve", fileId: files[0].id });
  signIn(outsider);
  assert.equal((await approve()).status, 403);
  await db.projectAccess.create({
    data: { projectId: a.id, userId: outsider.id, role: "VIEWER" },
  });
  assert.equal((await approve()).status, 204);
  assert.equal((await approve()).status, 204);
  assert.equal((await add(1)).status, 403);
  signIn(owner);
  assert.equal((await add(1)).status, 204);
  assert.equal((await add(1)).status, 404);
  assert.deepEqual(
    (
      await db.resultVersion.findMany({
        where: { imageId: target.id },
        orderBy: { number: "asc" },
        include: { _count: { select: { approvals: true } } },
      })
    ).map((v) => [v.number, v._count.approvals]),
    [
      [1, 1],
      [2, 0],
    ],
  );
  const shot = await db.planItem.create({
    data: { projectId: a.id, kind: "shot", title: "Subject" },
  });
  const g = await db.moodboardGroup.create({
    data: {
      name: "refs",
      ownerId: owner.id,
      images: { create: { filename: "ref.png", path: "/demo" } },
    },
    include: { images: true },
  });
  const person = await db.participant.create({
    data: { projectId: b.id, name: "Outside" },
  });
  const assign = (subjectId) =>
    call({
      action: "shot",
      id: shot.id,
      referenceId: g.images[0].id,
      subjectId,
    });
  assert.equal((await assign(null)).status, 404);
  await db.projectMoodboardLink.create({
    data: { projectId: a.id, groupId: g.id },
  });
  assert.equal((await assign(person.id)).status, 404);
  assert.equal((await assign(null)).status, 204);
  await db.moodboardGroup.delete({ where: { id: g.id } });
  await db.projectAccess.deleteMany({
    where: { projectId: a.id, userId: outsider.id },
  });
  await db.resultFile.deleteMany({
    where: { id: { in: files.map((f) => f.id) } },
  });
  await db.selectionImage.delete({ where: { id: target.id } });
  assert.equal(await db.versionApproval.count(), 0);
  signIn(null);
  console.log(
    "PASS: filename ambiguity, cross-project rejection, atomic assignment, independent version approvals and scoped shot references.",
  );
};
