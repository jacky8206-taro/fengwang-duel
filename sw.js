/* 封王決鬥 Service Worker：素材存在手機裡，只下載有改過的檔案。
   FILES 由 tools/build_sw.py 自動產生（檔名 → 內容雜湊），請勿手動修改。 */
/*FILES*/const FILES = {"ai.js":"bb53e1cfeb","app.js":"335c7cfd0f","audio.js":"87b38d7ebf","bgm_duel.mp3":"9c34e09c79","bgm_lobby.mp3":"1e6c7bc798","bgm_xmas.mp3":"4966fa18ff","btn_blue.webp":"8b87cc9988","btn_dark.webp":"f25e1548bb","btn_gold.webp":"5094468faf","btn_red.webp":"83d136e0f6","btn_teal.webp":"5b373654aa","c00.webp":"782920c0fc","c01.webp":"21026081a3","c02.webp":"a49b515251","c03.webp":"e5958589c6","c04.webp":"fae8f08820","c05.webp":"73ea5a4b1e","c06.webp":"4ad381a878","c07.webp":"72a95283dc","c08.webp":"f6a51d4314","c09.webp":"27c37e2181","c10.webp":"6a5b070014","c100.webp":"c147aced4a","c101.webp":"03b1ede2df","c102.webp":"25fd57fe77","c103.webp":"03a9f5e69c","c104.webp":"0adf442d67","c106.webp":"a747d22791","c107.webp":"e3e3a897c9","c108.webp":"4280e46379","c109.webp":"aea3aeef4e","c11.webp":"d24f13d1e2","c110.webp":"30489ef4bd","c111.webp":"ce8f6169e1","c112.webp":"bb50645d5e","c113.webp":"26fb00d546","c114.webp":"c1e891ede2","c115.webp":"531feabbc4","c116.webp":"9ec6caf367","c117.webp":"c3d5204264","c118.webp":"a15e188487","c119.webp":"09a7c58976","c12.webp":"1d9350bb2e","c120.webp":"0176321d93","c121.webp":"f72cb7464e","c122.webp":"b3f1ddbb0b","c123.webp":"d7ffb424ed","c124.webp":"2a78a927da","c125.webp":"c67ab6a3b2","c126.webp":"8a086cd3e7","c127.webp":"e3aff1ac1f","c128.webp":"6158cd182f","c129.webp":"e54af8c30a","c13.webp":"7aa73681e6","c130.webp":"b14b7f5a0f","c131.webp":"a927ba8c44","c132.webp":"6f1d69f97b","c133.webp":"0cda68204f","c134.webp":"cd3646086e","c135.webp":"5f4871d697","c136.webp":"ebde28cda2","c137.webp":"75f7d687c3","c138.webp":"b0b7742491","c139.webp":"89e363ecc8","c14.webp":"3554a9d9e3","c140.webp":"2a94decf11","c141.webp":"d5f660ea0c","c143.webp":"d3c1e86c60","c144.webp":"9d9408ef2f","c145.webp":"e4ebb79e91","c146.webp":"bf3842ef63","c147.webp":"f76d14edc1","c148.webp":"afc757b113","c15.webp":"0cc8c703c5","c150.webp":"55d7834c21","c151.webp":"9a29924c44","c152.webp":"e093edc8b6","c153.webp":"d590a64537","c154.webp":"8a5af5aa45","c155.webp":"b1af4c7ea1","c156.webp":"fdf061131c","c157.webp":"8e3864d5fe","c158.webp":"f595299981","c16.webp":"b4507c8261","c160.webp":"5c33cae0bf","c161.webp":"ff3ac3fc4f","c162.webp":"fc0c115c7c","c163.webp":"7c5993da39","c164.webp":"d8507c170c","c165.webp":"36e0fa9c78","c166.webp":"9fb901de47","c167.webp":"dfb0e278bc","c168.webp":"53850c88b5","c169.webp":"04c28e9d9e","c17.webp":"907b66aa93","c170.webp":"a98391bbbb","c171.webp":"1f28cd322a","c172.webp":"146cee2dec","c173.webp":"1c71d2fcd0","c174.webp":"a7ded07cd6","c175.webp":"665f624ddd","c176.webp":"0a3f441b6c","c177.webp":"edd170b2c4","c178.webp":"34ede62731","c179.webp":"8f8d7d8ae8","c18.webp":"3d48899a42","c180.webp":"ebbab4ba33","c181.webp":"8d914b7dbe","c182.webp":"63ec45cff3","c183.webp":"535092ab4c","c184.webp":"c2846acc8d","c185.webp":"9c2482652d","c186.webp":"7fc90d92f4","c187.webp":"03422d6412","c188.webp":"ca023f3374","c189.webp":"f3248b7b6f","c19.webp":"22dca62560","c190.webp":"aa3b658cc2","c191.webp":"01aea85f3a","c192.webp":"7d797cfed0","c193.webp":"6789ba0802","c194.webp":"0b9afe352c","c195.webp":"b40593ae33","c196.webp":"183246820d","c197.webp":"545f51bf16","c198.webp":"1aa4eda4ca","c199.webp":"a207f8c6d8","c20.webp":"a5a96cecbc","c200.webp":"17d8302ba3","c201.webp":"b82e87c265","c202.webp":"3b72614e48","c21.webp":"cbbc3539cc","c22.webp":"d099d3a5e7","c23.webp":"7b1bd67385","c24.webp":"27a5179e56","c25.webp":"9de280654c","c26.webp":"fa79cf9029","c27.webp":"4e63a4606c","c28.webp":"63a4ef469b","c29.webp":"bd7543c23c","c30.webp":"fad4cd13aa","c31.webp":"352607a16a","c32.webp":"60bce50992","c33.webp":"b4a336d66d","c34.webp":"c69872768c","c35.webp":"d068259215","c36.webp":"6a5d5a8ee4","c37.webp":"cbc024f1a1","c38.webp":"0f7032e39e","c39.webp":"12849a6a4b","c40.webp":"107e440bd2","c45.webp":"ce10b35b91","c46.webp":"ee00732c55","c47.webp":"9a4d7809cf","c48.webp":"fd46dcadb7","c49.webp":"98e5c77e1b","c50.webp":"686fededd8","c51.webp":"e9a4edaea9","c52.webp":"3e15fe6c52","c53.webp":"bbe308b00d","c54.webp":"2cd282a3d4","c55.webp":"a8172e9adc","c56.webp":"e6d2977a69","c57.webp":"01c4ece58d","c58.webp":"798f7841fc","c59.webp":"22a2893601","c60.webp":"7326f5e24f","c61.webp":"6c7157ec1a","c62.webp":"9d64bc7e68","c63.webp":"6dc1fe52b3","c64.webp":"a35be82413","c65.webp":"2d451dbb19","c66.webp":"58e9599d4c","c67.webp":"7466fa3642","c68.webp":"a25c6bda6c","c69.webp":"d95a0291a6","c70.webp":"7943cba559","c71.webp":"4f6adc9ca7","c72.webp":"25e8e36610","c73.webp":"7861a74631","c74.webp":"a5418c94bc","c75.webp":"bb87477f05","c76.webp":"149d21f329","c77.webp":"f1954f9c67","c78.webp":"d702705689","c79.webp":"86ef382bd7","c80.webp":"a8f2db1c7d","c81.webp":"2f57c89526","c82.webp":"dc14d63460","c83.webp":"7ab7528599","c84.webp":"4857fe705c","c85.webp":"c5a9b86b5f","c86.webp":"e63736d1d6","c87.webp":"0f67c70f35","c88.webp":"3afc4ab223","c89.webp":"07c48c4996","c90.webp":"8634fca307","c91.webp":"0bb20e70ba","c92.webp":"5c8db381bc","c93.webp":"1e8fc143d6","c94.webp":"7f1e29e376","c95.webp":"bb07572464","c96.webp":"e9f6e9d98e","c97.webp":"79005b8e8a","c98.webp":"165f7dfd52","c99.webp":"aebd6f8cfd","cards.js":"5f719df418","ch_glasses.webp":"db0f553a90","ch_hat.webp":"8a57210620","ch_king.webp":"0d2a4fbccb","ch_mask.webp":"96df3974fb","ch_middle.webp":"4fad5a5db8","ch_north.webp":"042b31be19","ch_queen.webp":"8a83a0268e","chain_link.webp":"f8862a2cd9","chain_tile.webp":"07af852921","classic_g2_board.webp":"fcc0ce0b66","classic_g2_pad_m.webp":"eb7f562ed1","classic_g2_pad_p.webp":"3eecc68a76","classic_g2_pad_s.webp":"85a4a6030a","classic_g2_pit.webp":"4445b6e63f","classic_g2_pit_gear_a.webp":"bd2114ab9c","classic_g2_pit_gear_b.webp":"ac01f2c1c4","classic_g2_shards_half.webp":"7b1a335a17","classic_g2_textbox.webp":"e0fbb81c00","cloud.js":"a8a10f39fc","collapse.js":"dc7a1a73f9","deck.js":"b1f05ac7d2","deck_slot.webp":"a8cc9c4e1e","demon_banner.webp":"45ec9f430c","demon_bg.webp":"86eb8c825e","demon_g2_board.webp":"3e59fcbe88","demon_g2_pad_m.webp":"1f539aebeb","demon_g2_pad_p.webp":"7366e00d7b","demon_g2_pad_s.webp":"c472144690","demon_g2_pit.webp":"74ba105057","demon_g2_pit_gear_a.webp":"51b78f58bd","demon_g2_pit_gear_b.webp":"70271da82b","demon_g2_shards_half.webp":"abe435127c","demon_g2_textbox.webp":"13371e792c","demon_medal.webp":"2b88eae44e","duelfx.css":"e0bd60ab55","duelfx.js":"d1750eedfe","emo_01.webp":"99df6dae74","emo_02.webp":"3ceaf38b04","emo_03.webp":"c36e465201","emo_04.webp":"bd82900f9d","emo_05.webp":"6358cb4b73","emo_06.webp":"281fd80c2c","emo_07.webp":"ac9a4b3b93","emo_08.webp":"7450b4c4c2","emo_09.webp":"4c2d209f92","emo_10.webp":"beefdba7cf","emo_11.webp":"5ad381656c","emo_12.webp":"abee7bb4ad","engine.js":"d1c5e33959","finalblow_ribbon.webp":"cdef9f0de8","forest_banner.webp":"3ef702fc17","forest_bg.webp":"122efaa252","forest_g2_board.webp":"0172c816aa","forest_g2_pad_m.webp":"bd7bfbef5c","forest_g2_pad_p.webp":"374542a38a","forest_g2_pad_s.webp":"6da6412bba","forest_g2_pit.webp":"158f0cbaa0","forest_g2_pit_gear_a.webp":"ac149ed00a","forest_g2_pit_gear_b.webp":"1b935219de","forest_g2_shards_half.webp":"20651c1a83","forest_g2_textbox.webp":"c66353bc87","forest_medal.webp":"54d71a22ea","g2_board.webp":"e12387f848","g2_pad_m.webp":"a894b05ef2","g2_pad_p.webp":"b5aa95cc55","g2_pad_s.webp":"fd0a7e73b2","g2_pit.webp":"57e4b8a26e","g2_pit_gear_a.webp":"6190e26ab6","g2_pit_gear_b.webp":"1cdc67c16f","g2_shards_half.webp":"a44aff2b49","g2_textbox.webp":"dceaf9c51c","gallery.js":"618ed1f746","gears_banner.webp":"787e13905d","gears_bg.webp":"89c33fa9b9","gears_medal.webp":"526d756817","gears_ui.css":"5c1f22b76d","gg_act_atk.webp":"fe1a3d06d4","gg_act_eff.webp":"11f4a8def1","gg_act_flip.webp":"5c43af3b0f","gg_act_pos.webp":"4b7be41f90","gg_act_set.webp":"033e0f7b95","gg_act_sum.webp":"06e5db71fa","gg_banner.webp":"381ab1f2fe","gg_banner_myturn.webp":"176a1edaa3","gg_banner_oppturn.webp":"853efb2d72","gg_banner_start.webp":"d9403b9204","gg_bar.webp":"1fe393d73a","gg_box.webp":"e0c6472c40","gg_btn_blue.webp":"03a6f3c1bc","gg_btn_info.webp":"65887c5af2","gg_btn_log.webp":"340967337d","gg_btn_menu.webp":"f391aeac5d","gg_btn_primary.webp":"6f89f0565e","gg_btn_red.webp":"1ddc8e59c5","gg_btn_secondary.webp":"ec24980687","gg_btn_teal.webp":"0f4b9d2ad0","gg_cancel.webp":"f1fb460803","gg_cardinfo_frame.webp":"a41c69efbb","gg_chain_badge.webp":"cb56abfe16","gg_coin_head.webp":"78f065f036","gg_coin_tail.webp":"11026ed9de","gg_hex.webp":"5e0968410e","gg_ic_back.webp":"f5eab53e3d","gg_ic_deck.webp":"5d02b70892","gg_ic_edit.webp":"b69e1e797b","gg_ic_filter.webp":"6967ee39c6","gg_ic_minus.webp":"c37483067c","gg_ic_plus.webp":"0ed7ce4c3a","gg_ic_save.webp":"e515221e8c","gg_ic_search.webp":"8660260eac","gg_ic_sort.webp":"1ae69f3bc6","gg_ic_trash.webp":"b1a440f7d9","gg_icon_atk.webp":"3dc9e2b26c","gg_icon_def.webp":"c7ec389580","gg_medal.webp":"5820161ce4","gg_panel_frame.webp":"307bb62371","gg_pill.webp":"4e65cd7909","gg_plate.webp":"44833f487a","gg_round.webp":"e507b77e5f","gg_sleeve.webp":"92a2b96d58","gg_title_bar.webp":"eb004202bc","glacier_banner.webp":"ee9d6dfe55","glacier_bg.webp":"9ac3fae79f","glacier_g2_board.webp":"68f8cfb36c","glacier_g2_pad_m.webp":"e574247680","glacier_g2_pad_p.webp":"8103e451b3","glacier_g2_pad_s.webp":"c2205d98c2","glacier_g2_pit.webp":"fb0874572b","glacier_g2_pit_gear_a.webp":"6396f3a01d","glacier_g2_pit_gear_b.webp":"6897c660a6","glacier_g2_shards_half.webp":"ec03bcef1c","glacier_g2_textbox.webp":"7460259f1e","glacier_medal.webp":"bea63dc1f3","grave_banner.webp":"515baa562c","grave_bg.webp":"255e4544b9","grave_g2_board.webp":"80f2ae998d","grave_g2_pad_m.webp":"739fda8ab3","grave_g2_pad_p.webp":"fe8c11bb24","grave_g2_pad_s.webp":"8239beef80","grave_g2_pit.webp":"cbda831b3d","grave_g2_pit_gear_a.webp":"9a06342930","grave_g2_pit_gear_b.webp":"1321652d98","grave_g2_shards_half.webp":"eb2bd07c1a","grave_g2_textbox.webp":"682f14660a","grave_medal.webp":"e504ed3e4c","ic_back.webp":"d2b740ea75","ic_close.webp":"f8ec9c80a0","ic_deck.webp":"d5c63890a7","ic_edit.webp":"dde5ecda7a","ic_filter.webp":"b14597bbe9","ic_info.webp":"32eb269e0e","ic_log.webp":"fae7b43759","ic_menu.webp":"3f6a89f073","ic_minus.webp":"8841ec54b1","ic_plus.webp":"84628b6764","ic_save.webp":"732099c740","ic_search.webp":"5c0e672d46","ic_sort.webp":"e094d08d2a","ic_trash.webp":"ee535d119d","icon-180.png":"624be93bd1","icon-192.png":"d03bf19e5a","icon-512.png":"0372adbf08","index.html":"02de980895","input_frame.webp":"6ebacb86d1","island_banner.webp":"f8ad0cdef8","island_bg.webp":"cf6a81ddb2","island_g2_board.webp":"4fc767cfe8","island_g2_pad_m.webp":"f09db90a2d","island_g2_pad_p.webp":"b50603c1a6","island_g2_pad_s.webp":"3ac3c8507a","island_g2_pit.webp":"221db06f29","island_g2_pit_gear_a.webp":"e45bcc1365","island_g2_pit_gear_b.webp":"77adfe3748","island_g2_shards_half.webp":"90d986e5ec","island_g2_textbox.webp":"07c937ad01","island_medal.webp":"14416f00a1","lab_banner.webp":"b40d63d2f6","lab_bg.webp":"fc403c1b19","lab_g2_board.webp":"66bcd6d888","lab_g2_pad_m.webp":"2af8730ba8","lab_g2_pad_p.webp":"02d181509a","lab_g2_pad_s.webp":"f2abddc8e4","lab_g2_pit.webp":"3b7d034dbe","lab_g2_pit_gear_a.webp":"2c9dac12b7","lab_g2_pit_gear_b.webp":"052bc74684","lab_g2_shards_half.webp":"6b350eb4aa","lab_g2_textbox.webp":"254017e5a2","lab_medal.webp":"181db43270","library_banner.webp":"b33e27ded0","library_bg.webp":"06cb46f4f6","library_g2_board.webp":"faab4d11a1","library_g2_pad_m.webp":"0d3bb51f2e","library_g2_pad_p.webp":"d40be5daf9","library_g2_pad_s.webp":"6139e3a716","library_g2_pit.webp":"ca0abb2d09","library_g2_pit_gear_a.webp":"edb0784dd3","library_g2_pit_gear_b.webp":"1e232a322e","library_g2_shards_half.webp":"a40279393b","library_g2_textbox.webp":"d0c446cb23","library_medal.webp":"48754642f8","lob_bg.webp":"ab173560a6","lob_bg_p.webp":"f820184be5","lob_btn_deck.webp":"be26488fdd","lob_btn_online.webp":"d5e69ebba7","lob_btn_solo.webp":"1466adb786","lob_btn_tutor.webp":"c661840988","lob_chibi.webp":"999d4043a6","lob_chibi_shadow.webp":"05611a478e","lob_crest.webp":"36eb28f042","lob_deckbar.webp":"919f89e9e2","lob_ic_gallery.webp":"47343c76cf","lob_ic_help.webp":"1080d1695c","lob_ic_look.webp":"c1af2f47d3","lob_ic_rank.webp":"45cb20fb91","lob_ic_replay.webp":"4ca8870734","lob_ic_set.webp":"c69e13aa4e","lob_nameplate.webp":"9cfb7e2630","lob_ver.webp":"434a87070a","manifest.webmanifest":"a94e67a3ab","orbit.js":"8963b15966","peerjs.min.js":"c2c48b561e","pg_cardslot.webp":"08ca63b134","pg_chip.webp":"c401f3077c","pg_chip_on.webp":"206b8ac905","pg_close.webp":"30083fefa3","pg_empty.webp":"7915765a59","pg_medal_1.webp":"1d4dc15396","pg_medal_2.webp":"0e639a1718","pg_medal_3.webp":"f951ef8eb6","pg_play.webp":"9b0cd05831","pg_row.webp":"fe453358b4","pg_search.webp":"33a6d48b44","pg_tab.webp":"b307a43850","pg_tab_on.webp":"c279f3cedb","pg_title.webp":"00db761645","privacy.html":"d5114c1db3","pwa.js":"90fbc4e61a","replay.js":"98b0303293","ruins_banner.webp":"1f86cdf983","ruins_bg.webp":"a3b4523dd1","ruins_g2_board.webp":"b92f2163cf","ruins_g2_pad_m.webp":"e1d46f4e7c","ruins_g2_pad_p.webp":"1b7b6097c7","ruins_g2_pad_s.webp":"b161b5da00","ruins_g2_pit.webp":"314f816405","ruins_g2_pit_gear_a.webp":"9a5eeacd55","ruins_g2_pit_gear_b.webp":"a1dfaac243","ruins_g2_shards_half.webp":"3bcae9151a","ruins_g2_textbox.webp":"a8075ad28a","ruins_medal.webp":"0d8b095706","sfx_absorb.mp3":"94f4b4f133","sfx_battle.mp3":"ef19a5b712","sfx_block.mp3":"a3557beeb6","sfx_chain.mp3":"c3d877b10a","sfx_chain_break.mp3":"20de12812d","sfx_click.mp3":"2ff1b9e7ac","sfx_damage.mp3":"3d8ed24302","sfx_dash.mp3":"26f8c105fe","sfx_declare.mp3":"14f97377b0","sfx_defeat.mp3":"20bbb7b74a","sfx_destroy.mp3":"4c804d82db","sfx_draw.mp3":"86064b3417","sfx_final.mp3":"d63f2841f7","sfx_heal.mp3":"58eb640165","sfx_impact.mp3":"cbb1810147","sfx_negate.mp3":"0a26ded4d0","sfx_phase.mp3":"8ddec4b4f1","sfx_place.mp3":"6698bc45fe","sfx_spell.mp3":"15ee0ffbf9","sfx_start.mp3":"4179aaa4c0","sfx_stat_dn.mp3":"e8c31fc4b5","sfx_stat_up.mp3":"ac81318b31","sfx_summon.mp3":"b1e934b123","sfx_summon_big.mp3":"c8f868400d","sfx_trap.mp3":"329708cd2c","sfx_turn.mp3":"1e2f4d0845","sfx_turn_opp.mp3":"3910d2a71b","sfx_victory.mp3":"607984ab5d","sleeve_01.webp":"90cceed5c7","sleeve_02.webp":"714c40d82b","sleeve_03.webp":"dc1517fed4","sleeve_04.webp":"bdd00705d2","sleeve_05.webp":"f434760379","sleeve_06.webp":"7e11dc832b","sleeve_07.webp":"446e95175f","sleeve_08.webp":"e02c046044","sleeve_09.webp":"78c71bfaa8","sleeve_10.webp":"3777bc69ee","sm01.webp":"3735938bd7","sm02.webp":"bb6cbd23c5","sm03.webp":"4e8539fc53","sm04.webp":"a4171cdb6d","sm05.webp":"f1aef9b474","sm06.webp":"4d6910f527","sm07.webp":"085e30b4d1","sm08.webp":"0c1e23219a","sm09.webp":"32fc4a8051","sm10.webp":"1f66bff4c1","sm106.webp":"6da524a285","sm107.webp":"29e0b6258d","sm108.webp":"aa208a6deb","sm109.webp":"28e033e8c8","sm11.webp":"95d27b245f","sm110.webp":"aa8e546b68","sm111.webp":"f8275caba6","sm112.webp":"567474a7f0","sm113.webp":"e4d8a0a4d6","sm114.webp":"e0ee7b4ca9","sm115.webp":"21677f8ea9","sm12.webp":"bbf7ed55a9","sm15.webp":"a98c48fae2","sm16.webp":"88d38a81c9","sm17.webp":"45eb471ec3","sm18.webp":"d7d7272e11","sm19.webp":"fee45df861","sm45.webp":"176eb9eae9","sm46.webp":"fc91aaced6","sm47.webp":"3770d13b0c","sm48.webp":"b5be380352","sm49.webp":"70a9444b40","sm50.webp":"8a01437306","sm51.webp":"817079375b","sm52.webp":"3ec47afeee","sm65.webp":"237d04f388","sm66.webp":"da3b604208","sm67.webp":"0faef499ab","sm69.webp":"ebfda6d5ab","sm71.webp":"4ae9d06152","sm73.webp":"165d984b5e","sm75.webp":"7cfce17a80","sm76.webp":"2867c78731","sm78.webp":"72749ea044","sm79.webp":"c7270f8d85","sm80.webp":"1595ad18b9","sm81.webp":"1b21feac3e","sm85.webp":"66be3eb142","sm86.webp":"7a0f238442","sm87.webp":"88a1ed7ddd","sm88.webp":"ded64a7986","sm89.webp":"e517a177e9","sm90.webp":"5f5e37c81a","style.css":"5d7a6ae286","supabase.min.js":"5c9171f5d7","tab_off.webp":"abdafb3fc6","tab_on.webp":"75f5f71a62","theme.css":"cab4b26ea5","theme.js":"a23ebb08ca","title_bar.webp":"d5cdcd4bdf","tok1.webp":"117fd68fe0","tok2.webp":"4e90e52351","tok3.webp":"af8cb8da89","tok4.webp":"3a91159612","tok5.webp":"a1b5a26e81","tutor.js":"10299dc61b","ui_banner.webp":"1f445d8719","ui_bg.webp":"f7c607fd3d","ui_btn.webp":"4b3ab4179f","ui_btn_act.webp":"0ea56339de","ui_btn_atk.webp":"ae1a7f044b","ui_btn_flip.webp":"f1e20fb520","ui_btn_pos.webp":"68a189d126","ui_btn_set.webp":"35416ca8ec","ui_btn_sum.webp":"de7055bb36","ui_coin_head.webp":"f9a5ad20d9","ui_coin_tail.webp":"a034cad575","ui_crack_01.webp":"62f207cc14","ui_crack_02.webp":"52440b4f83","ui_crack_03.webp":"f14446e4cf","ui_crack_04.webp":"021e041a2f","ui_crack_05.webp":"d6c6d1f11e","ui_crack_06.webp":"66cba2d7c7","ui_hex.webp":"737475680d","ui_logo.webp":"ac5548aac9","ui_medal.webp":"5b951486ee","ui_panel.webp":"6738aef7ad","ui_panel_frame.webp":"f7926f6624","ui_plate.webp":"ca802da7fe","ui_res_lose.webp":"2653f94b9c","ui_res_win.webp":"741eb2c81b","vfx_absvortex.webp":"5d3158e5f3","vfx_burst.webp":"27972040d1","vfx_chain.webp":"e55ee09f46","vfx_destroyburst.webp":"090869dcfc","vfx_gatering.webp":"0cd3216a5f","vfx_heal.webp":"099188c03e","vfx_magic.webp":"5afb02179e","vfx_matsvortex.webp":"90be75835a","vfx_pillar.webp":"fcf5812b5e","vfx_rays.webp":"2b36e108e2","vfx_seal.webp":"41e3840595","vfx_shield.webp":"24e069ac0f","vfx_slash.webp":"b83964340d","vfx_trap.webp":"7fd4e3b18e","volcano_banner.webp":"659701a77c","volcano_bg.webp":"970316840e","volcano_g2_board.webp":"51045b3c25","volcano_g2_pad_m.webp":"060da11043","volcano_g2_pad_p.webp":"c8fa12d44b","volcano_g2_pad_s.webp":"0397f51019","volcano_g2_pit.webp":"7a4b5f7411","volcano_g2_pit_gear_a.webp":"bca54094b1","volcano_g2_pit_gear_b.webp":"d0c719bc4b","volcano_g2_shards_half.webp":"bde319467b","volcano_g2_textbox.webp":"828e5f8837","volcano_medal.webp":"9fd6a096f6","xmas_banner.webp":"2647cedf36","xmas_bg.webp":"eed05fb674","xmas_g2_board.webp":"e21ea233e6","xmas_g2_pad_m.webp":"5815f9a39d","xmas_g2_pad_p.webp":"c153d8742d","xmas_g2_pad_s.webp":"a5eac54136","xmas_g2_pit.webp":"6167ce3bb3","xmas_g2_pit_gear_a.webp":"28721c8fb2","xmas_g2_pit_gear_b.webp":"573da240e5","xmas_g2_shards_half.webp":"63a30f9eb5","xmas_g2_textbox.webp":"e1c1c90f59","xmas_medal.webp":"b12eaed6d5"};/*END*/
const ASSET = 'fw-assets', CODE = 'fw-code';
const BASE = new URL('./', self.location).href;
const isCode = n => n === '' || /\.(html|js|css|webmanifest)$/.test(n);
const nameOf = url => { const u = new URL(url); return u.href.startsWith(BASE) ? decodeURIComponent(u.pathname.slice(new URL(BASE).pathname.length)) : null; };
const keyOf = n => BASE + n + '?h=' + FILES[n];

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil((async () => {
  // 清掉已經不用、或內容已經更新的舊素材
  const c = await caches.open(ASSET);
  for (const req of await c.keys()) { const n = nameOf(req.url); if (!n || req.url !== keyOf(n)) await c.delete(req); }
  await self.clients.claim();
})()));

async function asset(req, n) {
  const c = await caches.open(ASSET), key = keyOf(n);
  const hit = await c.match(key); if (hit) return hit;
  const res = await fetch(req);
  if (res.ok && res.status === 200) await c.put(key, res.clone());
  return res;
}
async function code(req, n) {
  // 程式與頁面：先抓網路（拿到最新版），網路太慢或離線時用手機裡的版本
  const c = await caches.open(CODE), key = BASE + (n || 'index.html');
  const net = fetch(req).then(res => { if (res.ok && res.status === 200) c.put(key, res.clone()); return res; });
  net.catch(() => { });
  const slow = new Promise(r => setTimeout(r, 4000));
  try {
    const res = await Promise.race([net, slow.then(() => null)]);
    if (res) return res;
    return (await c.match(key)) || await net;
  } catch (err) { const hit = await c.match(key); if (hit) return hit; throw err; }
}
async function font(req) {
  const c = await caches.open('fw-font'), hit = await c.match(req);
  if (hit) return hit;
  const res = await fetch(req); if (res.ok) c.put(req, res.clone()); return res;
}

self.addEventListener('fetch', e => {
  const req = e.request; if (req.method !== 'GET' || req.headers.has('range')) return;
  const u = new URL(req.url);
  if (u.hostname === 'fonts.googleapis.com' || u.hostname === 'fonts.gstatic.com') return e.respondWith(font(req));
  const n = nameOf(req.url); if (n === null) return;
  if (FILES[n] && !isCode(n)) return e.respondWith(asset(req, n));
  if (isCode(n) || req.mode === 'navigate') return e.respondWith(code(req, req.mode === 'navigate' ? 'index.html' : n));
});

/* 全素材預載與即時進度回報（支援首次進入下載全部素材，已快取者秒過，更新時僅補下載變動檔） */
let preloadBusy = null;
async function runPreloadAll(reply) {
  const send = msg => { try { if (reply) reply(msg); } catch (e) { } };
  const c = await caches.open(ASSET);
  const all = Object.keys(FILES).filter(n => !isCode(n));
  const total = all.length;
  const todo = [];
  for (const n of all) {
    if (!(await c.match(keyOf(n)))) todo.push(n);
  }
  let done = total - todo.length;
  let failed = [];
  send({ t: 'preloadProg', done, total, cached: done, failed: 0 });
  if (!todo.length) {
    send({ t: 'preloadDone', done, total, failed: 0 });
    return;
  }
  let lastEmit = 0;
  const emit = force => {
    const now = Date.now();
    if (force || now - lastEmit >= 80) {
      lastEmit = now;
      send({ t: 'preloadProg', done, total, failed: failed.length });
    }
  };
  const fetchOne = async n => {
    for (let attempt = 0; attempt < 3; attempt++) {
      try {
        const res = await fetch(BASE + n, { cache: 'no-cache' });
        if (res.ok && res.status === 200) {
          await c.put(keyOf(n), res);
          return true;
        }
      } catch (err) { }
      if (attempt < 2) await new Promise(r => setTimeout(r, 350 * (attempt + 1)));
    }
    return false;
  };
  let idx = 0;
  const worker = async () => {
    while (idx < todo.length) {
      const n = todo[idx++];
      const ok = await fetchOne(n);
      if (ok) done++; else failed.push(n);
      emit(false);
    }
  };
  const workers = [];
  const conc = Math.min(8, todo.length);
  for (let w = 0; w < conc; w++) workers.push(worker());
  await Promise.all(workers);
  emit(true);
  send({ t: 'preloadDone', done, total, failed: failed.length, failedFiles: failed.slice(0, 10) });
}

self.addEventListener('message', e => {
  if (!e.data) return;
  if (e.data.t === 'preloadAll') {
    const port = e.ports && e.ports[0];
    const reply = port
      ? msg => port.postMessage(msg)
      : msg => self.clients.matchAll({ includeUncontrolled: true }).then(cs => cs.forEach(cl => cl.postMessage(msg)));
    e.waitUntil((async () => {
      if (preloadBusy) { try { await preloadBusy; } catch (err) { } }
      preloadBusy = runPreloadAll(reply);
      try { await preloadBusy; } finally { preloadBusy = null; }
    })());
    return;
  }
  if (e.data.t === 'warm') {
    e.waitUntil((async () => {
      const c = await caches.open(ASSET);
      const todo = [];
      for (const n of Object.keys(FILES)) if (!isCode(n) && !(await c.match(keyOf(n)))) todo.push(n);
      let i = 0;
      const worker = async () => { while (i < todo.length) { const n = todo[i++]; try { const res = await fetch(BASE + n); if (res.ok && res.status === 200) await c.put(keyOf(n), res); } catch (err) { } } };
      await Promise.all([worker(), worker(), worker(), worker()]);
    })());
  }
});
